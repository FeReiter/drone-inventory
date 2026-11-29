using Microsoft.AspNetCore.Http.HttpResults;
using DroneInventory.Api.Persistence;

namespace DroneInventory.Api.Endpoints;

public static class DroneEndpoints
{
    public static void MapDroneEndpoints(this WebApplication app)
    {
        app.MapPost("/api/drones", CreateAsync);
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

    public sealed record CreateDroneRequest(string? Name, string? Description);
    public sealed record CreatedDrone(int Id, string Name, string? Description);
}
