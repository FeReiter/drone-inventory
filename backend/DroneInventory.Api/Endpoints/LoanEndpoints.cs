using System.Text.Json;
using DroneInventory.Api.Loans;
using DroneInventory.Api.Persistence;
using DroneInventory.Api.Time;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.EntityFrameworkCore;

namespace DroneInventory.Api.Endpoints;

public static class LoanEndpoints
{
    public static void MapLoanEndpoints(this WebApplication app)
    {
        app.MapPost("/api/loans", CreateAsync)
            .WithSummary("Drohne ausleihen");
        app.MapGet("/api/loans/active", ListActiveAsync)
            .WithSummary("Aktive Ausleihen auflisten");
        app.MapGet("/api/loans/history", ListHistoryAsync)
            .WithSummary("Ausleihhistorie abrufen");
        app.MapPost("/api/loans/{id:int}/return", ReturnAsync)
            .WithSummary("Drohne zurückgeben");
    }

    private static async Task<Results<Created<CreatedLoan>, ValidationProblem, ProblemHttpResult>> CreateAsync(
        CreateLoanRequest request, DroneInventoryDbContext db, ViennaCalendar calendar,
        CancellationToken cancellationToken)
    {
        var (items, errors) = LoanItemValidation.Validate(request.LoanItems);
        if (request.DroneId is not > 0)
        {
            errors["droneId"] = ["Wähle eine gültige Drohne aus."];
        }

        if (request.StudentGroupId is not > 0)
        {
            errors["studentGroupId"] = ["Wähle eine gültige Schülergruppe aus."];
        }

        if (errors.Count > 0)
        {
            return TypedResults.ValidationProblem(errors, detail: "Bitte korrigiere die markierten Felder.");
        }

        var droneId = request.DroneId!.Value;
        var studentGroupId = request.StudentGroupId!.Value;
        await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);
        if (!await db.Drones.AnyAsync(drone => drone.Id == droneId && !drone.IsDeleted, cancellationToken))
        {
            return TypedResults.Problem(statusCode: 404, title: "Drohne nicht gefunden",
                detail: "Die angegebene Drohne existiert nicht oder wurde gelöscht.");
        }

        if (!await db.StudentGroups.AnyAsync(group => group.Id == studentGroupId && !group.IsDeleted, cancellationToken))
        {
            return TypedResults.Problem(statusCode: 404, title: "Schülergruppe nicht gefunden",
                detail: "Die angegebene Schülergruppe existiert nicht oder wurde gelöscht.");
        }

        if (await db.Loans.AnyAsync(loan => loan.DroneId == droneId && loan.Status == LoanStatus.Active,
                cancellationToken))
        {
            return TypedResults.Problem(statusCode: 409, title: "Drohne bereits ausgeliehen",
                detail: "Für diese Drohne besteht bereits eine aktive Ausleihe.");
        }

        var loan = new Loan
        {
            DroneId = droneId,
            StudentGroupId = studentGroupId,
            LoanDate = calendar.Today(),
            Status = LoanStatus.Active
        };
        db.Loans.Add(loan);
        await db.SaveChangesAsync(cancellationToken);

        db.LoanItems.AddRange(items.Select(item => new LoanItem
        {
            LoanId = loan.Id,
            Type = item.Type,
            Quantity = item.Quantity
        }));
        await db.SaveChangesAsync(cancellationToken);
        await transaction.CommitAsync(cancellationToken);
        return TypedResults.Created((string?)null, new CreatedLoan(
            loan.Id, loan.DroneId, loan.StudentGroupId, loan.LoanDate, loan.ReturnDate,
            loan.Status.ToString(), items.Select(item => new CreatedLoanItem(item.Type.ToString(), item.Quantity)).ToArray()));
    }

    private static async Task<Ok<List<ActiveLoan>>> ListActiveAsync(
        DroneInventoryDbContext db, CancellationToken cancellationToken)
    {
        var loans =
            from loan in db.Loans
            where loan.Status == LoanStatus.Active
            join drone in db.Drones on loan.DroneId equals drone.Id
            join studentGroup in db.StudentGroups on loan.StudentGroupId equals studentGroup.Id
            select new ActiveLoan(loan.Id, drone.Name, studentGroup.Name, loan.LoanDate,
                db.LoanItems.Where(item => item.LoanId == loan.Id && item.Type == LoanItemType.Battery)
                    .Select(item => (int?)item.Quantity).FirstOrDefault() ?? 0,
                db.LoanItems.Where(item => item.LoanId == loan.Id && item.Type == LoanItemType.Propeller)
                    .Select(item => (int?)item.Quantity).FirstOrDefault() ?? 0);
        return TypedResults.Ok(await loans.ToListAsync(cancellationToken));
    }

    private static async Task<Ok<List<HistoricalLoan>>> ListHistoryAsync(
        DroneInventoryDbContext db, CancellationToken cancellationToken)
    {
        var loans =
            from loan in db.Loans
            where loan.Status == LoanStatus.Returned
            join drone in db.Drones on loan.DroneId equals drone.Id
            join studentGroup in db.StudentGroups on loan.StudentGroupId equals studentGroup.Id
            select new HistoricalLoan(loan.Id, drone.Name, studentGroup.Name, loan.LoanDate, loan.ReturnDate,
                "Returned",
                db.LoanItems.Where(item => item.LoanId == loan.Id && item.Type == LoanItemType.Battery)
                    .Select(item => (int?)item.Quantity).FirstOrDefault() ?? 0,
                db.LoanItems.Where(item => item.LoanId == loan.Id && item.Type == LoanItemType.Propeller)
                    .Select(item => (int?)item.Quantity).FirstOrDefault() ?? 0);
        return TypedResults.Ok(await loans.ToListAsync(cancellationToken));
    }

    public sealed record HistoricalLoan(int Id, string DroneName, string StudentGroupName, DateOnly LoanDate,
        DateOnly? ReturnDate, string Status, int BatteryQuantity, int PropellerQuantity);

    private static async Task<Results<Ok<ReturnedLoan>, ProblemHttpResult>> ReturnAsync(
        int id, DroneInventoryDbContext db, ViennaCalendar calendar, CancellationToken cancellationToken)
    {
        await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);
        var loan = await db.Loans.SingleOrDefaultAsync(loan => loan.Id == id, cancellationToken);
        if (loan is null)
        {
            return TypedResults.Problem(statusCode: 404, title: "Ausleihe nicht gefunden",
                detail: "Die angegebene Ausleihe existiert nicht.");
        }

        if (loan.Status != LoanStatus.Active)
        {
            return TypedResults.Problem(statusCode: 409, title: "Ausleihe bereits abgeschlossen",
                detail: "Für diese Ausleihe wurde bereits eine Rückgabe gespeichert.");
        }

        var returnDate = calendar.Today();
        if (returnDate < loan.LoanDate)
        {
            return TypedResults.Problem(statusCode: 400, title: "Ungültiges Rückgabedatum",
                detail: "Das Rückgabedatum liegt vor dem Ausleihdatum.");
        }

        loan.Status = LoanStatus.Returned;
        loan.ReturnDate = returnDate;
        await db.SaveChangesAsync(cancellationToken);
        await transaction.CommitAsync(cancellationToken);
        return TypedResults.Ok(new ReturnedLoan(loan.Id, loan.Status.ToString(), returnDate));
    }

    public sealed record ReturnedLoan(int Id, string Status, DateOnly ReturnDate);

    public sealed record ActiveLoan(int Id, string DroneName, string StudentGroupName, DateOnly LoanDate,
        int BatteryQuantity, int PropellerQuantity);

    public sealed record CreateLoanRequest(int? DroneId, int? StudentGroupId, JsonElement LoanItems);
    public sealed record CreatedLoan(int Id, int DroneId, int StudentGroupId, DateOnly LoanDate,
        DateOnly? ReturnDate, string Status, IReadOnlyList<CreatedLoanItem> LoanItems);
    public sealed record CreatedLoanItem(string Type, int Quantity);
}
