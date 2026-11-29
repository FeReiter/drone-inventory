using System.Text.Json;
using DroneInventory.Api.Loans;
using DroneInventory.Api.Persistence;

namespace DroneInventory.Api.Tests;

public sealed class LoanItemValidationTests
{
    [Theory]
    [InlineData("[]")]
    [InlineData("""[{"type":"Battery","quantity":0},{"type":"Propeller","quantity":0}]""")]
    public void AcceptsEmptyAndZeroQuantities(string input)
    {
        var (items, errors) = Validate(input);
        Assert.Empty(errors);
        Assert.Empty(items);
    }

    [Fact]
    public void AcceptsOmittedItems()
    {
        var (items, errors) = LoanItemValidation.Validate(default);
        Assert.Empty(errors);
        Assert.Empty(items);
    }

    [Fact]
    public void KeepsPositiveQuantitiesAndOmitsZero()
    {
        var (items, errors) = Validate("""[{"type":"Battery","quantity":0},{"type":"Propeller","quantity":8}]""");
        Assert.Empty(errors);
        Assert.Equal(new ValidatedLoanItem(LoanItemType.Propeller, 8), Assert.Single(items));
    }

    [Theory]
    [InlineData("""[{"type":"Battery","quantity":-1}]""", "loanItems[0].quantity")]
    [InlineData("""[{"type":"Propeller","quantity":1.5}]""", "loanItems[0].quantity")]
    [InlineData("""[{"type":"Cable","quantity":1}]""", "loanItems[0].type")]
    [InlineData("""[{"type":"Battery","quantity":2},{"type":"Battery","quantity":3}]""", "loanItems[1].type")]
    [InlineData("""[{"type":"Battery","quantity":0},{"type":"Battery","quantity":3}]""", "loanItems[1].type")]
    [InlineData("""[{"type":"Propeller","quantity":3},{"type":"Propeller","quantity":0}]""", "loanItems[1].type")]
    [InlineData("""[{"type":"Battery","quantity":2147483648}]""", "loanItems[0].quantity")]
    [InlineData("""[{"type":"Battery","quantity":"1"}]""", "loanItems[0].quantity")]
    [InlineData("""[{"type":"Battery"}]""", "loanItems[0].quantity")]
    [InlineData("""[null]""", "loanItems[0]")]
    [InlineData("""{}""", "loanItems")]
    public void RejectsWholeListOnValidationError(string input, string field)
    {
        var (items, errors) = Validate(input);
        Assert.Empty(items);
        Assert.NotEmpty(errors[field]);
    }

    private static (IReadOnlyList<ValidatedLoanItem> Items, Dictionary<string, string[]> Errors)
        Validate(string input)
    {
        using var document = JsonDocument.Parse(input);
        return LoanItemValidation.Validate(document.RootElement);
    }
}
