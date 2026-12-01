namespace DroneInventory.Api.Persistence;

public sealed class StudentGroup
{
    public int Id { get; set; }
    public required string Name { get; set; }
    public bool IsDeleted { get; set; }
}
