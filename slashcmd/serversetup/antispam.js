const { ApplicationCommandOptionType } = require("discord.js");
const Schema = require('../../schemas/antispam.js');
const ms = require('ms')


module.exports = {
    name: 'antispam',
    description: 'Configure the antispam system',
    permission: 'Administrator',
    options:[
        {
            name:'warnthreshold',
            description:'The amount of messages that can be sent in a given time interval before a warning is given',
            type:ApplicationCommandOptionType.Integer,
            required:true
        },
        {
            name:'mutethreshold',
            description:'The amount of messages that can be sent in a given time interval before a mute is given',
            type:ApplicationCommandOptionType.Integer,
            required:true
        },
        {
            name:'kickthreshold',
            description:'The amount of messages that can be sent in a given time interval before a kick is given',
            type:ApplicationCommandOptionType.Integer,
            required:true
        },
        {
            name:'banthreshold',
            description:'The amount of messages that can be sent in a given time interval before a ban is given',
            type:ApplicationCommandOptionType.Integer,
            required:true

        },
        {
            name:'unmutetime',
            description:'Amount of time (in minutes) that a user will be unmuted for after being muted.',
            type:ApplicationCommandOptionType.Integer,
            required:true
        },
        {
            name:'removemessage',
            description:'Remove Messages After Spam is detected(Default True)',
            type:ApplicationCommandOptionType.Boolean,
            required:true
        },
        {
            name:'timeinterval',
            description:'Time in which the messages are counted, such as 5s or 1m (at most 5m)',
            type:ApplicationCommandOptionType.String,
            required:true

        },
        {
            name:"maxdupeswarn",
            description:"Amount of duplicate messages that trigger a warning.",
            type:ApplicationCommandOptionType.Integer,
            required:false
        },
        {
            name:"maxdupesmute",
            description:"Amount of duplicate messages that trigger a mute.",
            type:ApplicationCommandOptionType.Integer,
            required:false
        },
        {
            name:"maxdupeskick",
            description:"Amount of duplicate messages that trigger a kick.",
            type:ApplicationCommandOptionType.Integer,
            required:false
        },
        {
            name:"maxdupesban",
            description:"Amount of duplicate messages that trigger a ban.",
            type:ApplicationCommandOptionType.Integer,
            required:false
        },
        {
            name:'ignorebots',
            description:'Should bots be ignored?(Default: true)',
            type:ApplicationCommandOptionType.Boolean,
            required:false
        },
    ],

    run: async (client, interaction) => {
        const { options } = interaction;
        const timeInterval = ms(options.getString('timeinterval'));
        if (!timeInterval || timeInterval < 0) {
            return interaction.followUp('Please give a time such as 5s or 1m for the time interval.');
        }
        await Schema.updateOne({ Guild: interaction.guild.id }, {
            $set: {
                warnThreshold: options.getInteger('warnthreshold'),
                muteThreshold: options.getInteger('mutethreshold'),
                kickThreshold: options.getInteger('kickthreshold'),
                banThreshold: options.getInteger('banthreshold'),
                unMuteTime: options.getInteger('unmutetime'),
                removeMessage: options.getBoolean('removemessage'),
                timeInterval,
                maxDuplicatesWarning: options.getInteger('maxdupeswarn'),
                maxDuplicatesMute: options.getInteger('maxdupesmute'),
                maxDuplicatesKick: options.getInteger('maxdupeskick'),
                maxDuplicatesBan: options.getInteger('maxdupesban'),
                ignoreBots: options.getBoolean('ignorebots') ?? true,
            },
        }, { upsert: true });
        await interaction.followUp('Antispam settings have been set.');
    }
}
