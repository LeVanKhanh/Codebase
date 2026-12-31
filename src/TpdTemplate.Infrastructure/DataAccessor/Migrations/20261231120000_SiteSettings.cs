using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace TpdTemplate.Infrastructure.DataAccessor.Migrations
{
    /// <inheritdoc />
    public partial class SiteSettings : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "SiteSettings",
                schema: "app",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    Language = table.Column<string>(type: "nvarchar(8)", maxLength: 8, nullable: false),
                    Appearance = table.Column<int>(type: "int", nullable: false),
                    CreatedBy = table.Column<string>(type: "nvarchar(256)", maxLength: 256, nullable: false),
                    CreatedDate = table.Column<DateTime>(type: "datetime2", nullable: false),
                    UpdatedBy = table.Column<string>(type: "nvarchar(256)", maxLength: 256, nullable: true),
                    UpdatedDate = table.Column<DateTime>(type: "datetime2", nullable: true),
                    Version = table.Column<Guid>(type: "uniqueidentifier", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_SiteSettings", x => x.Id);
                });

            migrationBuilder.InsertData(
                schema: "app",
                table: "SiteSettings",
                columns: new[] { "Id", "Appearance", "CreatedBy", "CreatedDate", "Language", "UpdatedBy", "UpdatedDate", "Version" },
                values: new object[] { 1, 1, "system", new DateTime(2026, 12, 31, 0, 0, 0, 0, DateTimeKind.Utc), "device", null, null, new Guid("6f0c7f0e-3a54-4a0e-9d53-1b7f0f6f2a01") });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "SiteSettings",
                schema: "app");
        }
    }
}
