using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace TpdTemplate.Infrastructure.DataAccessor.Migrations
{
    /// <inheritdoc />
    public partial class ProductDescriptionPicture : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "Description",
                schema: "app",
                table: "Product",
                type: "nvarchar(200)",
                maxLength: 200,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "Picture",
                schema: "app",
                table: "Product",
                type: "nvarchar(64)",
                maxLength: 64,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "SearchText",
                schema: "app",
                table: "Product",
                type: "nvarchar(362)",
                maxLength: 362,
                nullable: false,
                defaultValue: "",
                collation: "Latin1_General_100_BIN2");

            // The products that are already there: the same as SearchableText.Of in the domain, for Latin letters. From now on the domain fills it in.
            const string accented = "àáâãäåāăąạảấầẩẫậắằẳẵặçćĉċčďđèéêëēĕėęěẹẻẽếềểễệĝğġģĥìíîïĩīĭįỉịĵķĺļľñńņňòóôõöōŏőơọỏốồổỗộớờởỡợŕŗřśŝşšţťùúûüũūŭůűųưụủứừửữựŵýÿŷỳỵỷỹźżž";
            const string plain = "aaaaaaaaaaaaaaaaaaaaacccccddeeeeeeeeeeeeeeeeegggghiiiiiiiiiijklllnnnnooooooooooooooooooooorrrssssttuuuuuuuuuuuuuuuuuuwyyyyyyyzzz";
            // An accent can also be a character of its own, after its letter: these all become the first of them, which is then removed.
            const string firstAccent = "\u0300";
            string accents = string.Concat(Enumerable.Range(0x0300, 0x70).Select(code => (char)code));
            // EXEC: in a script, SQL Server would otherwise look for the new column before it exists.
            migrationBuilder.Sql($"""
                EXEC(N'UPDATE [app].[Product]
                SET [SearchText] = REPLACE(TRANSLATE(LOWER([Name] + NCHAR(10) + [Sku]) COLLATE Latin1_General_100_BIN2,
                    N''{accented}{accents}'', N''{plain}'' + REPLICATE(N''{firstAccent}'', {accents.Length})), N''{firstAccent}'', N'''')');
                """);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "Description",
                schema: "app",
                table: "Product");

            migrationBuilder.DropColumn(
                name: "Picture",
                schema: "app",
                table: "Product");

            migrationBuilder.DropColumn(
                name: "SearchText",
                schema: "app",
                table: "Product");
        }
    }
}
