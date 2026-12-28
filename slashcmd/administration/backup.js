const { ApplicationCommandOptionType } = require("discord.js");
const { handleBackup } = require("../../classes/backups");

module.exports = {
    name: 'backup',
    description: 'Server Backup!',
    permission:"Administrator",
    options: [{
            name: 'create',
            type: ApplicationCommandOptionType.Subcommand,
            description: 'Create Backup',
        },
        {
            name: 'info',
            type: ApplicationCommandOptionType.Subcommand,
            description: 'Get a Info About a Backup Id',
            options: [{
                name: 'backup-id',
                type: ApplicationCommandOptionType.String,
                description: 'The backup id you want info about',
                required: true,
            }]
        },
        {
            name: 'load',
            type: ApplicationCommandOptionType.Subcommand,
            description: 'Load your Backup',
            options: [{
                name: 'backup-id',
                type: ApplicationCommandOptionType.String,
                description: 'The backup id you want to load',
                required: true,
            }]
        },
        {
            name: 'delete',
            type: ApplicationCommandOptionType.Subcommand,
            description: 'Delete a Backup',
            options: [{
                name: 'backup-id',
                type: ApplicationCommandOptionType.String,
                description: 'The backup id you want to delete',
                required: true,
            }]
        }
    ],
  run: (client, interaction) =>
    handleBackup(interaction, interaction.options.getSubcommand(), interaction.options.getString("backup-id") ?? ""),
};
