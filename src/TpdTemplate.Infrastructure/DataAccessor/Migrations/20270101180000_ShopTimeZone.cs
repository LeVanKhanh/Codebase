using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace TpdTemplate.Infrastructure.DataAccessor.Migrations
{
    /// <inheritdoc />
    public partial class ShopTimeZone : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "TimeZone",
                schema: "app",
                table: "SiteSettings",
                type: "nvarchar(64)",
                maxLength: 64,
                nullable: false,
                defaultValue: "");

            migrationBuilder.UpdateData(
                schema: "app",
                table: "SiteSettings",
                keyColumn: "Id",
                keyValue: 1,
                column: "TimeZone",
                value: "Asia/Ho_Chi_Minh");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "TimeZone",
                schema: "app",
                table: "SiteSettings");
        }
    }
}
