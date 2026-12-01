using System.Text.Json;
using DroneInventory.Api.Persistence;

namespace DroneInventory.Api.Loans;

public static class LoanItemValidation
{
    public static (IReadOnlyList<ValidatedLoanItem> Items, Dictionary<string, string[]> Errors)
        Validate(JsonElement loanItems)
    {
        var items = new List<ValidatedLoanItem>();
        var errors = new Dictionary<string, string[]>();
        if (loanItems.ValueKind == JsonValueKind.Undefined)
        {
            return (items, errors);
        }

        if (loanItems.ValueKind != JsonValueKind.Array)
        {
            errors["loanItems"] = ["Zubehörpositionen müssen als Liste angegeben werden."];
            return (items, errors);
        }

        var types = new HashSet<LoanItemType>();
        var index = 0;
        foreach (var item in loanItems.EnumerateArray())
        {
            var field = $"loanItems[{index++}]";
            if (item.ValueKind != JsonValueKind.Object)
            {
                errors[field] = ["Eine Zubehörposition muss als Objekt angegeben werden."];
                continue;
            }

            var type = item.TryGetProperty("type", out var typeValue) && typeValue.ValueKind == JsonValueKind.String
                ? ParseType(typeValue.GetString())
                : null;
            if (type is null)
            {
                errors[$"{field}.type"] = ["Als Zubehör sind Akkus und Propeller zulässig."];
            }
            else if (!types.Add(type.Value))
            {
                errors[$"{field}.type"] = ["Jede Zubehörart darf höchstens einmal vorkommen."];
            }

            if (!item.TryGetProperty("quantity", out var quantityValue) ||
                quantityValue.ValueKind != JsonValueKind.Number ||
                !quantityValue.TryGetInt32(out var quantity) || quantity < 0)
            {
                errors[$"{field}.quantity"] = ["Die Menge muss eine nichtnegative ganze Zahl sein."];
            }
            else if (type is not null && quantity > 0)
            {
                items.Add(new ValidatedLoanItem(type.Value, quantity));
            }
        }

        return errors.Count == 0 ? (items, errors) : ([], errors);
    }

    private static LoanItemType? ParseType(string? type) => type switch
    {
        "Battery" => LoanItemType.Battery,
        "Propeller" => LoanItemType.Propeller,
        _ => null
    };
}

public sealed record ValidatedLoanItem(LoanItemType Type, int Quantity);
