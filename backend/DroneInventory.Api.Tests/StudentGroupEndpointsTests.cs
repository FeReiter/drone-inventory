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

public sealed class StudentGroupEndpointsTests : IAsyncLifetime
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
        app.MapStudentGroupEndpoints();

        await using var scope = app.Services.CreateAsyncScope();
        await scope.ServiceProvider.GetRequiredService<DroneInventoryDbContext>().Database.MigrateAsync();
        await app.StartAsync();
        client = new HttpClient { BaseAddress = new Uri(app.Urls.Single()) };
    }

    [Fact]
    public async Task StoresGroupsAndReturnsDuplicateNamesWithDifferentIds()
    {
        var first = await CreateAsync("Group 3");
        var second = await CreateAsync("  Group 3  ");
        Assert.True(first.Id > 0);
        Assert.NotEqual(first.Id, second.Id);
        Assert.Equal("Group 3", first.Name);
        Assert.Equal(first.Name, second.Name);
        var groups = await client.GetFromJsonAsync<StudentGroupEndpoints.StudentGroupResponse[]>("/api/student-groups");
        Assert.NotNull(groups);
        Assert.Equal(2, groups.Length);
        Assert.Contains(first, groups);
        Assert.Contains(second, groups);
    }

    [Fact]
    public async Task OneGroupCanBeReferencedByTwoActiveLoans()
    {
        var group = await CreateAsync("Group 3");
        await using var scope = app.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<DroneInventoryDbContext>();
        var first = new Drone { Name = "TELLO-02" };
        var second = new Drone { Name = "TELLO-07" };
        db.Drones.AddRange(first, second);
        await db.SaveChangesAsync();
        var date = new DateOnly(2026, 11, 29);
        db.Loans.AddRange(
            new Loan { DroneId = first.Id, StudentGroupId = group.Id, LoanDate = date, Status = LoanStatus.Active },
            new Loan { DroneId = second.Id, StudentGroupId = group.Id, LoanDate = date, Status = LoanStatus.Active });
        await db.SaveChangesAsync();
        Assert.Equal(2, await db.Loans.CountAsync(loan => loan.StudentGroupId == group.Id));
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
        using var response = await client.PostAsync("/api/student-groups", content);
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        using var problem = JsonDocument.Parse(await response.Content.ReadAsStringAsync());
        Assert.Equal(400, problem.RootElement.GetProperty("status").GetInt32());
        Assert.False(string.IsNullOrWhiteSpace(problem.RootElement.GetProperty("title").GetString()));
        Assert.False(string.IsNullOrWhiteSpace(problem.RootElement.GetProperty("detail").GetString()));
        Assert.Single(problem.RootElement.GetProperty("errors").GetProperty("name").EnumerateArray());
        await using var scope = app.Services.CreateAsyncScope();
        Assert.False(await scope.ServiceProvider.GetRequiredService<DroneInventoryDbContext>().StudentGroups.AnyAsync());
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

    private async Task<StudentGroupEndpoints.StudentGroupResponse> CreateAsync(string name)
    {
        using var response = await client.PostAsJsonAsync("/api/student-groups", new { name });
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        return (await response.Content.ReadFromJsonAsync<StudentGroupEndpoints.StudentGroupResponse>())!;
    }

    public async Task DisposeAsync()
    {
        client?.Dispose();
        await app.DisposeAsync();
        File.Delete(database);
    }
}
