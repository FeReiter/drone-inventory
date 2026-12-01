using Microsoft.AspNetCore.Http.HttpResults;
using DroneInventory.Api.Persistence;
using Microsoft.EntityFrameworkCore;

namespace DroneInventory.Api.Endpoints;

public static class DroneEndpoints
{
    public static void MapDroneEndpoints(this WebApplication app)
    {
        app.MapPost("/api/drones", CreateAsync)
            .WithSummary("Drohne anlegen");
        app.MapGet("/api/drones", ListAsync)
            .WithSummary("Drohnen mit Verfügbarkeit auflisten");
        app.MapDelete("/api/drones/{id:int}", DeleteAsync)
            .WithSummary("Drohne löschen");
    }

    private static async Task<Results<Created<CreatedDrone>, ValidationProblem>> CreateAsync(
        CreateDroneRequest request, DroneInventoryDbContext db, CancellationToken cancellationToken)
    {
        var name = request.Name?.Trim();
        if (name is null || name.Length is < 1 or > 100)
        {
            return TypedResults.ValidationProblem(
                new Dictionary<string, string[]> { ["name"] = ["Der Name muss 1 bis 100 Zeichen enthalten."] },
                detail: "Bitte korrigiere die markierten Felder.");
        }

        var drone = new Drone { Name = name, Description = request.Description };
        db.Drones.Add(drone);
        await db.SaveChangesAsync(cancellationToken);

        return TypedResults.Created((string?)null, new CreatedDrone(drone.Id, drone.Name, drone.Description));
    }

    private static async Task<Ok<List<ListedDrone>>> ListAsync(
        DroneInventoryDbContext db, CancellationToken cancellationToken)
    {
        var drones = await db.Drones
            .Where(drone => !drone.IsDeleted)
            .Select(drone => new ListedDrone(
                drone.Id, drone.Name, drone.Description,
                db.Loans.Any(loan => loan.DroneId == drone.Id && loan.Status == LoanStatus.Active)
                    ? "Loaned"
                    : "Available"))
            .ToListAsync(cancellationToken);
        return TypedResults.Ok(drones);
    }

    private static async Task<Results<NoContent, ProblemHttpResult>> DeleteAsync(
        int id, DroneInventoryDbContext db, CancellationToken cancellationToken)
    {
        // Use the same SQLite write lock as loan creation before checking eligibility.
        await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);
        var drone = await db.Drones.FindAsync([id], cancellationToken);
        if (drone is null)
        {
            return TypedResults.Problem(statusCode: 404, title: "Drohne nicht gefunden",
                detail: "Die angegebene Drohne existiert nicht.");
        }

        if (drone.IsDeleted)
        {
            return TypedResults.NoContent();
        }

        if (await db.Loans.AnyAsync(loan => loan.DroneId == id && loan.Status == LoanStatus.Active,
                cancellationToken))
        {
            return TypedResults.Problem(statusCode: 409, title: "Drohne kann nicht gelöscht werden",
                detail: "Für diese Drohne besteht mindestens eine aktive Ausleihe.");
        }

        drone.IsDeleted = true;
        await db.SaveChangesAsync(cancellationToken);
        await transaction.CommitAsync(cancellationToken);
        return TypedResults.NoContent();
    }

    public sealed record ListedDrone(int Id, string Name, string? Description, string Availability);
    public sealed record CreateDroneRequest(string? Name, string? Description);
    public sealed record CreatedDrone(int Id, string Name, string? Description);
}
