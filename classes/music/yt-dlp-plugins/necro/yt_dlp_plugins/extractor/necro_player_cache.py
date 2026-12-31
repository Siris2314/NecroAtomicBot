# Loaded by yt-dlp. YouTube's player script takes about 20 seconds to analyse on a small server, and yt-dlp does
# that again for every song. This switches on its own cache for the result, which it leaves off because it never
# deletes old files. ytdlp.js does that.
from yt_dlp.extractor.youtube.jsc._builtin.ejs import EJSBaseJCP

EJSBaseJCP._ENABLE_PREPROCESSED_PLAYER_CACHE = True
