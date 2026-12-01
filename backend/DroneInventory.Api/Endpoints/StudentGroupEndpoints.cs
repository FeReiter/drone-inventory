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
            .Select(group => new StudentGroupResponse(group.Id, group.Name))
            .ToListAsync(cancellationToken);
        return TypedResults.Ok(groups);
    }

    public sealed record CreateStudentGroupRequest(string? Name);
    public sealed record StudentGroupResponse(int Id, string Name);
}
