using System.Collections.Concurrent;
using System.Data.Common;
using System.Globalization;
using System.Net;
using System.Net.Http.Json;
using System.Text;
using System.Text.Json;
using DroneInventory.Api.Endpoints;
using DroneInventory.Api.Errors;
using DroneInventory.Api.Persistence;
using DroneInventory.Api.Time;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Hosting;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Diagnostics;
using Microsoft.Extensions.DependencyInjection;

namespace DroneInventory.Api.Tests;

public sealed class LoanEndpointsTests : IAsyncLifetime
{
    private readonly string database = Path.Combine(Path.GetTempPath(), $"{Guid.NewGuid()}.sqlite");
    private readonly FixedTimeProvider clock = new();
    private readonly ConcurrentLoanConnections concurrentConnections = new();
    private readonly FirstTransactionGate firstTransaction = new();
    private WebApplication app = null!;
    private HttpClient client = null!;
    private Drone drone = null!;
    private Drone secondDrone = null!;
    private StudentGroup group = null!;

    public async Task InitializeAsync()
    {
        var builder = WebApplication.CreateBuilder();
        builder.WebHost.UseUrls("http://127.0.0.1:0");
        builder.Services.AddApiProblemDetails();
        builder.Services.AddSingleton<TimeProvider>(clock);
        builder.Services.AddSingleton<ViennaCalendar>();
        builder.Services.AddDbContext<DroneInventoryDbContext>(options =>
            options.UseSqlite($"Data Source={database};Pooling=False;Foreign Keys=True")
                .AddInterceptors(concurrentConnections, firstTransaction));
        app = builder.Build();
        app.UseApiProblemDetails();
        app.Use(async (context, next) =>
        {
            if (DateTimeOffset.TryParse(context.Request.Headers["X-Test-Clock"].ToString(),
                    CultureInfo.InvariantCulture, DateTimeStyles.None, out var instant))
            {
                clock.RequestTime.Value = instant;
            }

            await next(context);
        });
        app.MapLoanEndpoints();
        app.MapDroneEndpoints();
        app.MapStudentGroupEndpoints();

        await using var scope = app.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<DroneInventoryDbContext>();
        await db.Database.MigrateAsync();
        drone = new Drone { Name = "TELLO-07" };
        secondDrone = new Drone { Name = "TELLO-02" };
        group = new StudentGroup { Name = "Group 3" };
        db.AddRange(drone, secondDrone, group);
        await db.SaveChangesAsync();
        await app.StartAsync();
        client = new HttpClient { BaseAddress = new Uri(app.Urls.Single()) };
    }

    [Fact]
    public async Task PersistsLoanWithViennaDateAndItemsAndAllowsAnotherDroneForSameGroup()
    {
        using var response = await PostAsync(drone.Id, group.Id,
            """[{"type":"Battery","quantity":4},{"type":"Propeller","quantity":8}]""");
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        var body = await response.Content.ReadFromJsonAsync<JsonElement>();
        var id = body.GetProperty("id").GetInt32();
        Assert.True(id > 0);
        Assert.Equal(drone.Id, body.GetProperty("droneId").GetInt32());
        Assert.Equal(group.Id, body.GetProperty("studentGroupId").GetInt32());
        Assert.Equal("2026-08-19", body.GetProperty("loanDate").GetString());
        Assert.Equal(JsonValueKind.Null, body.GetProperty("returnDate").ValueKind);
        Assert.Equal("Active", body.GetProperty("status").GetString());
        Assert.Equal(2, body.GetProperty("loanItems").GetArrayLength());

        using var second = await PostAsync(secondDrone.Id, group.Id);
        Assert.Equal(HttpStatusCode.Created, second.StatusCode);

        await using var scope = app.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<DroneInventoryDbContext>();
        var stored = await db.Loans.SingleAsync(loan => loan.Id == id);
        Assert.Equal(drone.Id, stored.DroneId);
        Assert.Equal(group.Id, stored.StudentGroupId);
        Assert.Equal(new DateOnly(2026, 8, 19), stored.LoanDate);
        Assert.Null(stored.ReturnDate);
        Assert.Equal(LoanStatus.Active, stored.Status);
        Assert.Equal(2, await db.Loans.CountAsync(loan => loan.StudentGroupId == group.Id));
        var items = await db.LoanItems.Where(item => item.LoanId == id).ToListAsync();
        Assert.Equal(2, items.Count);
        Assert.Contains(items, item => item.Type == LoanItemType.Battery && item.Quantity == 4);
        Assert.Contains(items, item => item.Type == LoanItemType.Propeller && item.Quantity == 8);
        var drones = await client.GetFromJsonAsync<DroneEndpoints.ListedDrone[]>("/api/drones");
        Assert.Contains(drones!, item => item.Id == drone.Id && item.Availability == "Loaned");
    }

    [Theory]
    [InlineData(null)]
    [InlineData("[]")]
    [InlineData("""[{"type":"Battery","quantity":0},{"type":"Propeller","quantity":0}]""")]
    public async Task AcceptsEmptyAndZeroQuantitiesWithoutStoringItems(string? items)
    {
        using var response = await PostAsync(drone.Id, group.Id, items);
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        var body = await response.Content.ReadFromJsonAsync<JsonElement>();
        Assert.Equal(0, body.GetProperty("loanItems").GetArrayLength());
        Assert.Equal("2026-08-19", body.GetProperty("loanDate").GetString());
        Assert.Equal(JsonValueKind.Null, body.GetProperty("returnDate").ValueKind);
        Assert.Equal("Active", body.GetProperty("status").GetString());
        var id = body.GetProperty("id").GetInt32();
        var active = Assert.Single((await client.GetFromJsonAsync<LoanEndpoints.ActiveLoan[]>("/api/loans/active"))!);
        Assert.Equal(id, active.Id);
        Assert.Equal(0, active.BatteryQuantity);
        Assert.Equal(0, active.PropellerQuantity);
        await AssertCountsAsync(1, 0);

        using var returned = await ReturnAsync(id);
        Assert.Equal(HttpStatusCode.OK, returned.StatusCode);
        var history = Assert.Single((await client.GetFromJsonAsync<LoanEndpoints.HistoricalLoan[]>("/api/loans/history"))!);
        Assert.Equal(id, history.Id);
        Assert.Equal(history.LoanDate, history.ReturnDate);
        Assert.Equal(0, history.BatteryQuantity);
        Assert.Equal(0, history.PropellerQuantity);
        await AssertCountsAsync(1, 0);
    }

    [Theory]
    [InlineData("""[{"type":"Battery","quantity":-1},{"type":"Propeller","quantity":8}]""", "loanItems[0].quantity")]
    [InlineData("""[{"type":"Battery","quantity":4},{"type":"Propeller","quantity":1.5}]""", "loanItems[1].quantity")]
    [InlineData("""[{"type":"Cable","quantity":1}]""", "loanItems[0].type")]
    [InlineData("""[{"type":"Battery","quantity":0},{"type":"Battery","quantity":3}]""", "loanItems[1].type")]
    [InlineData("""[{"type":"Propeller","quantity":2},{"type":"Propeller","quantity":3}]""", "loanItems[1].type")]
    [InlineData("""[{"type":"Battery","quantity":2},{"type":"Battery","quantity":3}]""", "loanItems[1].type")]
    [InlineData("""[{"type":"Propeller","quantity":3},{"type":"Propeller","quantity":0}]""", "loanItems[1].type")]
    [InlineData("""[{"type":"Battery","quantity":2147483648}]""", "loanItems[0].quantity")]
    [InlineData("""[{"type":"Battery","quantity":"1"}]""", "loanItems[0].quantity")]
    [InlineData("""[{"type":"Battery"}]""", "loanItems[0].quantity")]
    [InlineData("""[null]""", "loanItems[0]")]
    [InlineData("""{}""", "loanItems")]
    public async Task RejectsInvalidItemsWithFieldErrorAndNoPartialRows(string items, string field)
    {
        using var response = await PostAsync(drone.Id, group.Id, items);
        var problem = await AssertProblemAsync(response, HttpStatusCode.BadRequest);
        Assert.NotEmpty(problem.GetProperty("errors").GetProperty(field).EnumerateArray());
        await AssertCountsAsync(0, 0);
    }

    [Fact]
    public async Task RejectsMissingIdsWithFieldErrors()
    {
        using var response = await client.PostAsJsonAsync("/api/loans", new { });
        var problem = await AssertProblemAsync(response, HttpStatusCode.BadRequest);
        var errors = problem.GetProperty("errors");
        Assert.True(errors.TryGetProperty("droneId", out _));
        Assert.True(errors.TryGetProperty("studentGroupId", out _));
        await AssertCountsAsync(0, 0);
    }

    [Theory]
    [InlineData(true)]
    [InlineData(false)]
    public async Task RejectsUnknownReferencesWithoutPersisting(bool unknownDrone)
    {
        using var response = await PostAsync(unknownDrone ? int.MaxValue : drone.Id, unknownDrone ? group.Id : int.MaxValue);
        await AssertProblemAsync(response, HttpStatusCode.NotFound);
        await AssertCountsAsync(0, 0);
    }

    [Fact]
    public async Task RejectsSecondLoanWithoutChangingOriginal()
    {
        using var first = await PostAsync(drone.Id, group.Id);
        Assert.Equal(HttpStatusCode.Created, first.StatusCode);
        using var second = await PostAsync(drone.Id, group.Id, """[{"type":"Battery","quantity":4}]""");
        await AssertProblemAsync(second, HttpStatusCode.Conflict);
        await AssertCountsAsync(1, 0);
    }

    [Fact]
    public async Task ConcurrentRequestsUseDifferentConnectionsAndStoreOnlyTheWinner()
    {
        var otherGroup = new StudentGroup { Name = "Group 4" };
        await using (var scope = app.Services.CreateAsyncScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<DroneInventoryDbContext>();
            db.StudentGroups.Add(otherGroup);
            await db.SaveChangesAsync();
        }

        concurrentConnections.Enabled = true;
        var first = PostAsync(drone.Id, group.Id, """[{"type":"Battery","quantity":4}]""");
        var second = PostAsync(drone.Id, otherGroup.Id, """[{"type":"Propeller","quantity":8}]""");
        var responses = await Task.WhenAll(first, second);
        concurrentConnections.Enabled = false;

        using var firstResponse = responses[0];
        using var secondResponse = responses[1];
        var connections = concurrentConnections.Opened.ToArray();
        Assert.Equal(2, connections.Length);
        Assert.NotSame(connections[0], connections[1]);
        var created = Assert.Single(responses, response => response.StatusCode == HttpStatusCode.Created);
        var conflict = Assert.Single(responses, response => response.StatusCode == HttpStatusCode.Conflict);
        await AssertProblemAsync(conflict, HttpStatusCode.Conflict);
        var firstWon = ReferenceEquals(created, firstResponse);
        var winner = firstWon ? group.Id : otherGroup.Id;
        var loser = firstWon ? otherGroup.Id : group.Id;

        using var sequential = await PostAsync(drone.Id, loser, """[{"type":"Battery","quantity":9}]""");
        await AssertProblemAsync(sequential, HttpStatusCode.Conflict);

        await using var readScope = app.Services.CreateAsyncScope();
        var readDb = readScope.ServiceProvider.GetRequiredService<DroneInventoryDbContext>();
        var loan = await readDb.Loans.SingleAsync();
        Assert.Equal(LoanStatus.Active, loan.Status);
        Assert.Equal(drone.Id, loan.DroneId);
        Assert.Equal(winner, loan.StudentGroupId);
        var item = await readDb.LoanItems.SingleAsync();
        Assert.Equal(loan.Id, item.LoanId);
        Assert.Equal(firstWon ? LoanItemType.Battery : LoanItemType.Propeller, item.Type);
        Assert.Equal(firstWon ? 4 : 8, item.Quantity);
    }

    [Fact]
    public async Task ItemInsertFailureRollsBackLoanAndEarlierItem()
    {
        await using (var setupScope = app.Services.CreateAsyncScope())
        {
            var setupDb = setupScope.ServiceProvider.GetRequiredService<DroneInventoryDbContext>();
            await setupDb.Database.ExecuteSqlRawAsync("""
                CREATE TRIGGER FailSecondLoanItem
                BEFORE INSERT ON LoanItems
                WHEN EXISTS (SELECT 1 FROM Loans WHERE Id = NEW.LoanId)
                 AND EXISTS (SELECT 1 FROM LoanItems WHERE LoanId = NEW.LoanId)
                BEGIN
                    SELECT RAISE(ABORT, 'Simulierter SQLite-Schreibfehler');
                END;
                """);
        }

        const string items = """[{"type":"Battery","quantity":4},{"type":"Propeller","quantity":8}]""";
        using var failed = await PostAsync(drone.Id, group.Id, items);
        var problem = await AssertProblemAsync(failed, HttpStatusCode.InternalServerError);
        Assert.DoesNotContain("Simulierter SQLite-Schreibfehler", problem.GetRawText());

        // The request scope closed its unpooled connection before this new read.
        await AssertCountsAsync(0, 0);
        var drones = await client.GetFromJsonAsync<DroneEndpoints.ListedDrone[]>("/api/drones");
        Assert.Equal("Available", Assert.Single(drones!, value => value.Id == drone.Id).Availability);

        await using (var repairScope = app.Services.CreateAsyncScope())
        {
            var repairDb = repairScope.ServiceProvider.GetRequiredService<DroneInventoryDbContext>();
            await repairDb.Database.ExecuteSqlRawAsync("DROP TRIGGER FailSecondLoanItem");
        }

        using var retried = await PostAsync(drone.Id, group.Id, items);
        Assert.Equal(HttpStatusCode.Created, retried.StatusCode);
        await AssertCountsAsync(1, 2);
    }

    [Fact]
    public async Task ActiveListShowsNamesDateAndQuantitiesAndExcludesReturned()
    {
        Assert.Empty((await client.GetFromJsonAsync<LoanEndpoints.ActiveLoan[]>("/api/loans/active"))!);
        using var created = await PostAsync(drone.Id, group.Id,
            """[{"type":"Battery","quantity":4},{"type":"Propeller","quantity":8}]""");
        Assert.Equal(HttpStatusCode.Created, created.StatusCode);
        using var other = await PostAsync(secondDrone.Id, group.Id, """[{"type":"Battery","quantity":1}]""");
        Assert.Equal(HttpStatusCode.Created, other.StatusCode);
        await using (var scope = app.Services.CreateAsyncScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<DroneInventoryDbContext>();
            db.Loans.Add(new Loan { DroneId = drone.Id, StudentGroupId = group.Id,
                LoanDate = new DateOnly(2026, 8, 10), ReturnDate = new DateOnly(2026, 8, 11), Status = LoanStatus.Returned });
            await db.SaveChangesAsync();
        }

        var json = await client.GetFromJsonAsync<JsonElement>("/api/loans/active");
        Assert.Equal(2, json.GetArrayLength());
        var first = Assert.Single(json.EnumerateArray(), row => row.GetProperty("droneName").GetString() == "TELLO-07");
        Assert.Equal("Group 3", first.GetProperty("studentGroupName").GetString());
        Assert.Equal("2026-08-19", first.GetProperty("loanDate").GetString());
        Assert.Equal(4, first.GetProperty("batteryQuantity").GetInt32());
        Assert.Equal(8, first.GetProperty("propellerQuantity").GetInt32());
        var second = Assert.Single(json.EnumerateArray(), row => row.GetProperty("droneName").GetString() == "TELLO-02");
        Assert.Equal(1, second.GetProperty("batteryQuantity").GetInt32());
        Assert.Equal(0, second.GetProperty("propellerQuantity").GetInt32());
    }

    [Theory]
    [InlineData(false)]
    [InlineData(true)]
    public async Task ReturnPreservesOriginalDataAndRejectsRepetition(bool createNewLoan)
    {
        using var created = await PostAsync(drone.Id, group.Id,
            """[{"type":"Battery","quantity":4},{"type":"Propeller","quantity":8}]""");
        Assert.Equal(HttpStatusCode.Created, created.StatusCode);
        var original = (await created.Content.ReadFromJsonAsync<LoanEndpoints.CreatedLoan>())!;
        clock.UtcNow = new DateTimeOffset(2026, 8, 19, 22, 30, 0, TimeSpan.Zero);
        using var returned = await ReturnAsync(original.Id);
        Assert.Equal(HttpStatusCode.OK, returned.StatusCode);
        var json = await returned.Content.ReadFromJsonAsync<JsonElement>();
        Assert.Equal(original.Id, json.GetProperty("id").GetInt32());
        Assert.Equal("Returned", json.GetProperty("status").GetString());
        Assert.Equal("2026-08-20", json.GetProperty("returnDate").GetString());
        await AssertAvailabilityAsync("Available");

        if (createNewLoan)
        {
            using var newLoan = await PostAsync(drone.Id, group.Id, """[{"type":"Battery","quantity":1}]""");
            Assert.Equal(HttpStatusCode.Created, newLoan.StatusCode);
        }

        clock.UtcNow = clock.UtcNow.AddDays(1);
        using var repeated = await ReturnAsync(original.Id);
        await AssertProblemAsync(repeated, HttpStatusCode.Conflict);
        await AssertAvailabilityAsync(createNewLoan ? "Loaned" : "Available");
        await AssertStoredLoanAsync(original, LoanStatus.Returned, new DateOnly(2026, 8, 20));
        if (createNewLoan)
        {
            await using var scope = app.Services.CreateAsyncScope();
            var db = scope.ServiceProvider.GetRequiredService<DroneInventoryDbContext>();
            var current = await db.Loans.SingleAsync(loan => loan.Id != original.Id);
            Assert.Equal(LoanStatus.Active, current.Status);
            Assert.Null(current.ReturnDate);
            Assert.Equal(drone.Id, current.DroneId);
            Assert.Equal(group.Id, current.StudentGroupId);
            Assert.Equal(new DateOnly(2026, 8, 20), current.LoanDate);
            var item = await db.LoanItems.SingleAsync(item => item.LoanId == current.Id);
            Assert.Equal(LoanItemType.Battery, item.Type);
            Assert.Equal(1, item.Quantity);
        }
    }

    [Fact]
    public async Task ReturnRejectsUnknownIdAndEarlierDateWithoutChangingLoan()
    {
        using var created = await PostAsync(drone.Id, group.Id, """[{"type":"Battery","quantity":4}]""");
        var original = (await created.Content.ReadFromJsonAsync<LoanEndpoints.CreatedLoan>())!;
        using var missing = await ReturnAsync(int.MaxValue);
        await AssertProblemAsync(missing, HttpStatusCode.NotFound);
        await AssertStoredLoanAsync(original, LoanStatus.Active, null);
        clock.UtcNow = clock.UtcNow.AddDays(-1);
        using var early = await ReturnAsync(original.Id);
        await AssertProblemAsync(early, HttpStatusCode.BadRequest);
        await AssertStoredLoanAsync(original, LoanStatus.Active, null);
        await AssertAvailabilityAsync("Loaned");
    }

    private Task<HttpResponseMessage> ReturnAsync(int id) => client.PostAsync($"/api/loans/{id}/return", null);

    private async Task AssertAvailabilityAsync(string expected)
    {
        var drones = await client.GetFromJsonAsync<DroneEndpoints.ListedDrone[]>("/api/drones");
        Assert.Equal(expected, Assert.Single(drones!, item => item.Id == drone.Id).Availability);
    }

    private async Task AssertStoredLoanAsync(LoanEndpoints.CreatedLoan original, LoanStatus status, DateOnly? returnDate)
    {
        await using var scope = app.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<DroneInventoryDbContext>();
        var stored = await db.Loans.SingleAsync(loan => loan.Id == original.Id);
        Assert.Equal(original.DroneId, stored.DroneId);
        Assert.Equal(original.StudentGroupId, stored.StudentGroupId);
        Assert.Equal(original.LoanDate, stored.LoanDate);
        Assert.Equal(status, stored.Status);
        Assert.Equal(returnDate, stored.ReturnDate);
        var items = await db.LoanItems.Where(item => item.LoanId == original.Id).ToListAsync();
        Assert.Equal(original.LoanItems.OrderBy(item => item.Type), items
            .Select(item => new LoanEndpoints.CreatedLoanItem(item.Type.ToString(), item.Quantity))
            .OrderBy(item => item.Type));
    }

    [Fact]
    public async Task ConcurrentReturnsKeepOnlyTheWinnersReturnDate()
    {
        using var created = await PostAsync(drone.Id, group.Id, """[{"type":"Battery","quantity":4}]""");
        var original = (await created.Content.ReadFromJsonAsync<LoanEndpoints.CreatedLoan>())!;
        using var first = new HttpRequestMessage(HttpMethod.Post, $"/api/loans/{original.Id}/return");
        using var second = new HttpRequestMessage(HttpMethod.Post, $"/api/loans/{original.Id}/return");
        first.Headers.Add("X-Test-Clock", "2026-08-19T22:30:00Z");
        second.Headers.Add("X-Test-Clock", "2026-08-20T22:30:00Z");
        concurrentConnections.Enabled = true;
        var results = await Task.WhenAll(client.SendAsync(first), client.SendAsync(second));
        concurrentConnections.Enabled = false;
        using var firstResponse = results[0];
        using var secondResponse = results[1];
        var connections = concurrentConnections.Opened.ToArray();
        Assert.Equal(2, connections.Length);
        Assert.NotSame(connections[0], connections[1]);
        var success = Assert.Single(results, result => result.StatusCode == HttpStatusCode.OK);
        await AssertProblemAsync(Assert.Single(results, result => result.StatusCode == HttpStatusCode.Conflict),
            HttpStatusCode.Conflict);
        var expected = new DateOnly(2026, 8, ReferenceEquals(success, firstResponse) ? 20 : 21);
        var body = (await success.Content.ReadFromJsonAsync<LoanEndpoints.ReturnedLoan>())!;
        Assert.Equal(expected, body.ReturnDate);
        await AssertStoredLoanAsync(original, LoanStatus.Returned, expected);
        await AssertAvailabilityAsync("Available");
    }

    [Fact]
    public async Task StorageFailureDuringReturnLeavesOriginalLoanAndItemsActive()
    {
        using var created = await PostAsync(drone.Id, group.Id, """[{"type":"Battery","quantity":4}]""");
        var original = (await created.Content.ReadFromJsonAsync<LoanEndpoints.CreatedLoan>())!;
        await using (var scope = app.Services.CreateAsyncScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<DroneInventoryDbContext>();
            await db.Database.ExecuteSqlRawAsync("""
                CREATE TRIGGER FailReturn
                AFTER UPDATE ON Loans
                WHEN OLD.Status = 'Active' AND NEW.Status = 'Returned' AND NEW.ReturnDate IS NOT NULL
                BEGIN
                    SELECT RAISE(FAIL, 'Simulierter SQLite-Rückgabefehler');
                END;
                """);
        }

        using var failed = await ReturnAsync(original.Id);
        var problem = await AssertProblemAsync(failed, HttpStatusCode.InternalServerError);
        Assert.DoesNotContain("Simulierter SQLite-Rückgabefehler", problem.GetRawText());
        await AssertStoredLoanAsync(original, LoanStatus.Active, null);
        await AssertAvailabilityAsync("Loaned");
    }

    [Fact]
    public async Task HistoryReadsReturnedLoansAfterReopeningAndShowsMissingTypesAsZero()
    {
        Assert.Empty((await client.GetFromJsonAsync<LoanEndpoints.HistoricalLoan[]>("/api/loans/history"))!);
        using var created = await PostAsync(drone.Id, group.Id,
            """[{"type":"Battery","quantity":4},{"type":"Propeller","quantity":8}]""");
        var original = (await created.Content.ReadFromJsonAsync<LoanEndpoints.CreatedLoan>())!;
        using var partial = await PostAsync(secondDrone.Id, group.Id, """[{"type":"Propeller","quantity":3}]""");
        var partialLoan = (await partial.Content.ReadFromJsonAsync<LoanEndpoints.CreatedLoan>())!;
        clock.UtcNow = clock.UtcNow.AddDays(1);
        using var returned = await ReturnAsync(original.Id);
        Assert.Equal(HttpStatusCode.OK, returned.StatusCode);
        using var secondReturn = await ReturnAsync(partialLoan.Id);
        Assert.Equal(HttpStatusCode.OK, secondReturn.StatusCode);
        using var active = await PostAsync(drone.Id, group.Id);
        Assert.Equal(HttpStatusCode.Created, active.StatusCode);

        var history = await client.GetFromJsonAsync<LoanEndpoints.HistoricalLoan[]>("/api/loans/history");
        Assert.NotNull(history);
        Assert.Equal(2, history.Length);
        Assert.Contains(new LoanEndpoints.HistoricalLoan(original.Id, "TELLO-07", "Group 3",
            new DateOnly(2026, 8, 19), new DateOnly(2026, 8, 20), "Returned", 4, 8), history);
        Assert.Contains(new LoanEndpoints.HistoricalLoan(partialLoan.Id, "TELLO-02", "Group 3",
            new DateOnly(2026, 8, 19), new DateOnly(2026, 8, 20), "Returned", 0, 3), history);
    }

    [Fact]
    public async Task ReopenDatabaseAndLoanSameDroneAgainWithoutChangingHistory()
    {
        using var created = await PostAsync(drone.Id, group.Id,
            """[{"type":"Battery","quantity":4},{"type":"Propeller","quantity":8}]""");
        Assert.Equal(HttpStatusCode.Created, created.StatusCode);
        var original = (await created.Content.ReadFromJsonAsync<LoanEndpoints.CreatedLoan>())!;
        clock.UtcNow = clock.UtcNow.AddDays(1);
        using var returned = await ReturnAsync(original.Id);
        Assert.Equal(HttpStatusCode.OK, returned.StatusCode);
        await AssertAvailabilityAsync("Available");
        var expected = new LoanEndpoints.HistoricalLoan(original.Id, "TELLO-07", "Group 3",
            new DateOnly(2026, 8, 19), new DateOnly(2026, 8, 20), "Returned", 4, 8);
        var historyBefore = await client.GetFromJsonAsync<LoanEndpoints.HistoricalLoan[]>("/api/loans/history");
        Assert.Equal(expected, Assert.Single(historyBefore!));

        clock.UtcNow = clock.UtcNow.AddDays(1);
        using var second = await PostAsync(drone.Id, group.Id, """[{"type":"Propeller","quantity":3}]""");
        Assert.Equal(HttpStatusCode.Created, second.StatusCode);
        var next = (await second.Content.ReadFromJsonAsync<LoanEndpoints.CreatedLoan>())!;
        Assert.NotEqual(original.Id, next.Id);
        Assert.Equal(original.DroneId, next.DroneId);
        Assert.Equal(new DateOnly(2026, 8, 21), next.LoanDate);
        await AssertAvailabilityAsync("Loaned");

        // Each HTTP request uses a new unpooled SQLite connection to the same file.
        var historyAfter = await client.GetFromJsonAsync<LoanEndpoints.HistoricalLoan[]>("/api/loans/history");
        Assert.Equal(expected, Assert.Single(historyAfter!));
        await AssertStoredLoanAsync(original, LoanStatus.Returned, expected.ReturnDate);
        await AssertStoredLoanAsync(next, LoanStatus.Active, null);
        var active = await client.GetFromJsonAsync<LoanEndpoints.ActiveLoan[]>("/api/loans/active");
        Assert.Equal(next.Id, Assert.Single(active!).Id);
        await AssertCountsAsync(2, 3);
    }

    [Theory]
    [InlineData(true)]
    [InlineData(false)]
    public async Task DeletesKnownResourceIdempotentlyAndRejectsFutureLoans(bool deleteDrone)
    {
        using var missing = await DeleteResourceAsync(deleteDrone, int.MaxValue);
        await AssertProblemAsync(missing, HttpStatusCode.NotFound);

        using var deleted = await DeleteResourceAsync(deleteDrone);
        using var repeated = await DeleteResourceAsync(deleteDrone);
        Assert.Equal(HttpStatusCode.NoContent, deleted.StatusCode);
        Assert.Equal(HttpStatusCode.NoContent, repeated.StatusCode);
        Assert.Empty(await deleted.Content.ReadAsByteArrayAsync());

        var drones = (await client.GetFromJsonAsync<DroneEndpoints.ListedDrone[]>("/api/drones"))!;
        var groups = (await client.GetFromJsonAsync<StudentGroupEndpoints.StudentGroupResponse[]>("/api/student-groups"))!;
        Assert.Equal(!deleteDrone, drones.Any(item => item.Id == drone.Id));
        Assert.Contains(drones, item => item.Id == secondDrone.Id);
        Assert.Equal(deleteDrone, groups.Any(item => item.Id == group.Id));

        using var rejected = await PostAsync(drone.Id, group.Id, """[{"type":"Battery","quantity":4}]""");
        await AssertProblemAsync(rejected, HttpStatusCode.NotFound);
        await AssertCountsAsync(0, 0);
    }

    [Theory]
    [InlineData(true)]
    [InlineData(false)]
    public async Task ActiveLoanPreventsDeletionUntilReturnAndHistoryRetainsOriginalData(bool deleteDrone)
    {
        using var created = await PostAsync(drone.Id, group.Id,
            """[{"type":"Battery","quantity":4},{"type":"Propeller","quantity":8}]""");
        Assert.Equal(HttpStatusCode.Created, created.StatusCode);
        var original = (await created.Content.ReadFromJsonAsync<LoanEndpoints.CreatedLoan>())!;
        using var blocked = await DeleteResourceAsync(deleteDrone);
        await AssertProblemAsync(blocked, HttpStatusCode.Conflict);

        var drones = (await client.GetFromJsonAsync<DroneEndpoints.ListedDrone[]>("/api/drones"))!;
        var groups = (await client.GetFromJsonAsync<StudentGroupEndpoints.StudentGroupResponse[]>("/api/student-groups"))!;
        Assert.Contains(drones, item => item.Id == drone.Id && item.Availability == "Loaned");
        Assert.Contains(groups, item => item.Id == group.Id);

        clock.UtcNow = clock.UtcNow.AddDays(1);
        using var returned = await ReturnAsync(original.Id);
        Assert.Equal(HttpStatusCode.OK, returned.StatusCode);
        var before = Assert.Single((await client.GetFromJsonAsync<LoanEndpoints.HistoricalLoan[]>("/api/loans/history"))!);
        using var deleted = await DeleteResourceAsync(deleteDrone);
        using var otherDeleted = await DeleteResourceAsync(!deleteDrone);
        Assert.Equal(HttpStatusCode.NoContent, deleted.StatusCode);
        Assert.Equal(HttpStatusCode.NoContent, otherDeleted.StatusCode);

        var after = Assert.Single((await client.GetFromJsonAsync<LoanEndpoints.HistoricalLoan[]>("/api/loans/history"))!);
        Assert.Equal(before, after);
        Assert.Equal(new LoanEndpoints.HistoricalLoan(original.Id, "TELLO-07", "Group 3",
            new DateOnly(2026, 8, 19), new DateOnly(2026, 8, 20), "Returned", 4, 8), after);
        await AssertStoredLoanAsync(original, LoanStatus.Returned, new DateOnly(2026, 8, 20));
        await AssertCountsAsync(1, 2);

        await using var scope = app.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<DroneInventoryDbContext>();
        Assert.True((await db.Drones.SingleAsync(item => item.Id == drone.Id)).IsDeleted);
        Assert.True((await db.StudentGroups.SingleAsync(item => item.Id == group.Id)).IsDeleted);
    }

    [Theory]
    [InlineData(true, true)]
    [InlineData(true, false)]
    [InlineData(false, true)]
    [InlineData(false, false)]
    public async Task ConcurrentDeleteAndLoanSerializeInBothOrders(bool deleteDrone, bool deleteFirst)
    {
        concurrentConnections.Enabled = true;
        concurrentConnections.WaitForBoth = false;
        firstTransaction.Enabled = true;

        var first = deleteFirst ? DeleteResourceAsync(deleteDrone) : PostAsync(drone.Id, group.Id);
        await firstTransaction.Started.Task.WaitAsync(TimeSpan.FromSeconds(10));
        var second = deleteFirst ? PostAsync(drone.Id, group.Id) : DeleteResourceAsync(deleteDrone);
        try
        {
            await concurrentConnections.BothOpened.WaitAsync(TimeSpan.FromSeconds(10));
        }
        finally
        {
            firstTransaction.Release.TrySetResult();
        }

        using var winner = await first;
        using var loser = await second;
        concurrentConnections.Enabled = false;
        firstTransaction.Enabled = false;
        var connections = concurrentConnections.Opened.ToArray();
        Assert.Equal(2, connections.Length);
        Assert.NotSame(connections[0], connections[1]);

        Assert.Equal(deleteFirst ? HttpStatusCode.NoContent : HttpStatusCode.Created, winner.StatusCode);
        await AssertProblemAsync(loser, deleteFirst ? HttpStatusCode.NotFound : HttpStatusCode.Conflict);
        await AssertCountsAsync(deleteFirst ? 0 : 1, 0);

        await using var scope = app.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<DroneInventoryDbContext>();
        var storedDrone = await db.Drones.SingleAsync(item => item.Id == drone.Id);
        var storedGroup = await db.StudentGroups.SingleAsync(item => item.Id == group.Id);
        Assert.Equal(deleteFirst && deleteDrone, storedDrone.IsDeleted);
        Assert.Equal(deleteFirst && !deleteDrone, storedGroup.IsDeleted);
    }

    private Task<HttpResponseMessage> DeleteResourceAsync(bool deleteDrone, int? id = null) =>
        deleteDrone ? client.DeleteAsync($"/api/drones/{id ?? drone.Id}")
            : client.DeleteAsync($"/api/student-groups/{id ?? group.Id}");

    private sealed class FirstTransactionGate : DbTransactionInterceptor
    {
        public bool Enabled { get; set; }
        public TaskCompletionSource Started { get; } = new(TaskCreationOptions.RunContinuationsAsynchronously);
        public TaskCompletionSource Release { get; } = new(TaskCreationOptions.RunContinuationsAsynchronously);

        public override async ValueTask<DbTransaction> TransactionStartedAsync(DbConnection connection,
            TransactionEndEventData eventData, DbTransaction result, CancellationToken cancellationToken = default)
        {
            if (Enabled && Started.TrySetResult())
            {
                await Release.Task.WaitAsync(TimeSpan.FromSeconds(15), cancellationToken);
            }

            return result;
        }
    }

    private sealed class ConcurrentLoanConnections : DbConnectionInterceptor
    {
        private readonly TaskCompletionSource bothOpened = new(TaskCreationOptions.RunContinuationsAsynchronously);
        public bool Enabled { get; set; }
        public bool WaitForBoth { get; set; } = true;
        public Task BothOpened => bothOpened.Task;
        public ConcurrentQueue<DbConnection> Opened { get; } = new();

        public override async Task ConnectionOpenedAsync(DbConnection connection, ConnectionEndEventData eventData,
            CancellationToken cancellationToken = default)
        {
            if (Enabled)
            {
                Opened.Enqueue(connection);
                if (Opened.Count >= 2)
                {
                    bothOpened.TrySetResult();
                }

                if (WaitForBoth)
                {
                    await BothOpened.WaitAsync(TimeSpan.FromSeconds(10), cancellationToken);
                }
            }
        }
    }

    private async Task<HttpResponseMessage> PostAsync(int droneId, int groupId, string? items = null)
    {
        var itemsProperty = items is null ? "" : $",\"loanItems\":{items}";
        using var content = new StringContent(
            $"{{\"droneId\":{droneId},\"studentGroupId\":{groupId}{itemsProperty}}}",
            Encoding.UTF8, "application/json");
        return await client.PostAsync("/api/loans", content);
    }

    private static async Task<JsonElement> AssertProblemAsync(HttpResponseMessage response, HttpStatusCode status)
    {
        Assert.Equal(status, response.StatusCode);
        Assert.Equal("application/problem+json", response.Content.Headers.ContentType?.MediaType);
        var problem = await response.Content.ReadFromJsonAsync<JsonElement>();
        Assert.Equal((int)status, problem.GetProperty("status").GetInt32());
        Assert.False(string.IsNullOrWhiteSpace(problem.GetProperty("title").GetString()));
        Assert.False(string.IsNullOrWhiteSpace(problem.GetProperty("detail").GetString()));
        return problem;
    }

    private async Task AssertCountsAsync(int loans, int items)
    {
        await using var scope = app.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<DroneInventoryDbContext>();
        Assert.Equal(loans, await db.Loans.CountAsync());
        Assert.Equal(items, await db.LoanItems.CountAsync());
    }

    public async Task DisposeAsync()
    {
        client?.Dispose();
        await app.DisposeAsync();
        File.Delete(database);
    }

    private sealed class FixedTimeProvider : TimeProvider
    {
        public DateTimeOffset UtcNow { get; set; } = new(2026, 8, 18, 22, 30, 0, TimeSpan.Zero);
        public AsyncLocal<DateTimeOffset?> RequestTime { get; } = new();
        public override DateTimeOffset GetUtcNow() => RequestTime.Value ?? UtcNow;
    }
}
