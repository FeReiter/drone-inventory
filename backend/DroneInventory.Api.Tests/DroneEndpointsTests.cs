using System.Net;
using System.Net.Http.Json;
using System.Text;
using System.Text.Json;
using DroneInventory.Api.Endpoints;
using DroneInventory.Api.Errors;
using DroneInventory.Api.Persistence;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Hosting;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace DroneInventory.Api.Tests;

public sealed class DroneEndpointsTests : IAsyncLifetime
{
    private readonly string database = Path.Combine(Path.GetTempPath(), $"{Guid.NewGuid()}.sqlite");
    private WebApplication app = null!;
    private HttpClient client = null!;

    public async Task InitializeAsync()
    {
        var builder = WebApplication.CreateBuilder();
        builder.WebHost.UseUrls("http://127.0.0.1:0");
        builder.Services.AddApiProblemDetails();
        builder.Services.AddDbContext<DroneInventoryDbContext>(options =>
            options.UseSqlite($"Data Source={database};Pooling=False"));
        app = builder.Build();
        app.UseApiProblemDetails();
        app.MapDroneEndpoints();

        await using var scope = app.Services.CreateAsyncScope();
        await scope.ServiceProvider.GetRequiredService<DroneInventoryDbContext>().Database.MigrateAsync();
        await app.StartAsync();
        client = new HttpClient { BaseAddress = new Uri(app.Urls.Single()) };
    }

    [Fact]
    public async Task StoresDescriptionAndAllowsDuplicateNormalizedNames()
    {
        const string description = "SSID: TELLO-9FA21B, rechter Propellerschutz beschädigt";
        var first = await CreateAsync("TELLO-07", description);
        var second = await CreateAsync("  TELLO-07  ");
        Assert.True(first.Id > 0);
        Assert.NotEqual(first.Id, second.Id);
        Assert.Equal("TELLO-07", first.Name);
        Assert.Equal(first.Name, second.Name);
        Assert.Equal(description, first.Description);
        await using var scope = app.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<DroneInventoryDbContext>();
        var stored = await db.Drones.SingleAsync(drone => drone.Id == first.Id);
        Assert.Equal(first.Name, stored.Name);
        Assert.Equal(description, stored.Description);
        Assert.Empty(await db.Loans.ToListAsync());
    }

    [Theory]
    [InlineData("{}", false)]
    [InlineData("{\"name\":null}", false)]
    [InlineData("{\"name\":\"\"}", false)]
    [InlineData("{\"name\":\"   \"}", false)]
    [InlineData("", true)]
    public async Task RejectsInvalidNamesWithoutPersisting(string json, bool overLimit)
    {
        using var content = new StringContent(
            overLimit ? JsonSerializer.Serialize(new { name = new string('x', 101) }) : json,
            Encoding.UTF8, "application/json");
        using var response = await client.PostAsync("/api/drones", content);
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        using var problem = JsonDocument.Parse(await response.Content.ReadAsStringAsync());
        Assert.Equal(400, problem.RootElement.GetProperty("status").GetInt32());
        Assert.False(string.IsNullOrWhiteSpace(problem.RootElement.GetProperty("title").GetString()));
        Assert.False(string.IsNullOrWhiteSpace(problem.RootElement.GetProperty("detail").GetString()));
        Assert.Single(problem.RootElement.GetProperty("errors").GetProperty("name").EnumerateArray());
        await using var scope = app.Services.CreateAsyncScope();
        Assert.False(await scope.ServiceProvider.GetRequiredService<DroneInventoryDbContext>().Drones.AnyAsync());
    }

    [Theory]
    [InlineData(1)]
    [InlineData(100)]
    public async Task AcceptsNameBoundariesWithSpecialCharacters(int length)
    {
        var name = new string('x', length - 1) + "Ä";
        var result = await CreateAsync($" {name} ");
        Assert.Equal(name, result.Name);
    }

    [Fact]
    public async Task ListsAnEmptyInventory()
    {
        var drones = await client.GetFromJsonAsync<DroneEndpoints.ListedDrone[]>("/api/drones");
        Assert.NotNull(drones);
        Assert.Empty(drones);
    }

    [Fact]
    public async Task ListsAvailabilityFromActiveLoansOnly()
    {
        var available = await CreateAsync("TELLO-02", "Beschreibung A");
        var loaned = await CreateAsync("TELLO-07", "Beschreibung B");
        var returned = await CreateAsync("TELLO-08");

        await using var scope = app.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<DroneInventoryDbContext>();
        var group = new StudentGroup { Name = "Group 3" };
        db.StudentGroups.Add(group);
        await db.SaveChangesAsync();
        var date = new DateOnly(2026, 11, 29);
        db.Loans.AddRange(
            new Loan { DroneId = loaned.Id, StudentGroupId = group.Id, LoanDate = date, Status = LoanStatus.Active },
            new Loan { DroneId = returned.Id, StudentGroupId = group.Id, LoanDate = date, ReturnDate = date, Status = LoanStatus.Returned });
        await db.SaveChangesAsync();

        var drones = await client.GetFromJsonAsync<DroneEndpoints.ListedDrone[]>("/api/drones");

        Assert.NotNull(drones);
        Assert.Equal(3, drones.Length);
        Assert.Contains(new DroneEndpoints.ListedDrone(available.Id, "TELLO-02", "Beschreibung A", "Available"), drones);
        Assert.Contains(new DroneEndpoints.ListedDrone(loaned.Id, "TELLO-07", "Beschreibung B", "Loaned"), drones);
        Assert.Contains(new DroneEndpoints.ListedDrone(returned.Id, "TELLO-08", null, "Available"), drones);
    }

    private async Task<DroneEndpoints.CreatedDrone> CreateAsync(string name, string? description = null)
    {
        using var response = await client.PostAsJsonAsync("/api/drones", new { name, description });
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        return (await response.Content.ReadFromJsonAsync<DroneEndpoints.CreatedDrone>())!;
    }

    public async Task DisposeAsync()
    {
        client?.Dispose();
        await app.DisposeAsync();
        File.Delete(database);
    }
}
