using DroneInventory.Api.Persistence;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.EntityFrameworkCore;

namespace DroneInventory.Api.Endpoints;

public static class StudentGroupEndpoints
{
    public static void MapStudentGroupEndpoints(this WebApplication app)
    {
        app.MapPost("/api/student-groups", CreateAsync)
            .WithSummary("Schülergruppe anlegen");
        app.MapGet("/api/student-groups", ListAsync)
            .WithSummary("Schülergruppen auflisten");
        app.MapDelete("/api/student-groups/{id:int}", DeleteAsync)
            .WithSummary("Schülergruppe löschen");
    }

    private static async Task<Results<Created<StudentGroupResponse>, ValidationProblem>> CreateAsync(
        CreateStudentGroupRequest request, DroneInventoryDbContext db, CancellationToken cancellationToken)
    {
        var name = request.Name?.Trim();
        if (name is null || name.Length is < 1 or > 100)
        {
            return TypedResults.ValidationProblem(
                new Dictionary<string, string[]> { ["name"] = ["Der Name muss 1 bis 100 Zeichen enthalten."] },
                detail: "Bitte korrigiere die markierten Felder.");
        }

        var group = new StudentGroup { Name = name };
        db.StudentGroups.Add(group);
        await db.SaveChangesAsync(cancellationToken);
        return TypedResults.Created((string?)null, new StudentGroupResponse(group.Id, group.Name));
    }

    private static async Task<Ok<List<StudentGroupResponse>>> ListAsync(
        DroneInventoryDbContext db, CancellationToken cancellationToken)
    {
        var groups = await db.StudentGroups
            .Where(group => !group.IsDeleted)
            .Select(group => new StudentGroupResponse(group.Id, group.Name))
            .ToListAsync(cancellationToken);
        return TypedResults.Ok(groups);
    }

    private static async Task<Results<NoContent, ProblemHttpResult>> DeleteAsync(
        int id, DroneInventoryDbContext db, CancellationToken cancellationToken)
    {
        // Use the same SQLite write lock as loan creation before checking eligibility.
        await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);
        var group = await db.StudentGroups.FindAsync([id], cancellationToken);
        if (group is null)
        {
            return TypedResults.Problem(statusCode: 404, title: "Schülergruppe nicht gefunden",
                detail: "Die angegebene Schülergruppe existiert nicht.");
        }

        if (group.IsDeleted)
        {
            return TypedResults.NoContent();
        }

        if (await db.Loans.AnyAsync(loan => loan.StudentGroupId == id && loan.Status == LoanStatus.Active,
                cancellationToken))
        {
            return TypedResults.Problem(statusCode: 409, title: "Schülergruppe kann nicht gelöscht werden",
                detail: "Für diese Schülergruppe besteht mindestens eine aktive Ausleihe.");
        }

        group.IsDeleted = true;
        await db.SaveChangesAsync(cancellationToken);
        await transaction.CommitAsync(cancellationToken);
        return TypedResults.NoContent();
    }

    public sealed record CreateStudentGroupRequest(string? Name);
    public sealed record StudentGroupResponse(int Id, string Name);
}
