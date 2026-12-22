package io.github.jkusa87art.music

import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.media.audiofx.Equalizer
import android.os.Handler
import android.os.Looper
import androidx.media3.common.AudioAttributes
import androidx.media3.common.C
import androidx.media3.common.MediaItem
import androidx.media3.common.MediaMetadata
import androidx.media3.common.PlaybackException
import androidx.media3.common.Player
import androidx.media3.exoplayer.ExoPlayer
import androidx.media3.session.DefaultMediaNotificationProvider
import androidx.media3.session.MediaSession
import androidx.media3.session.MediaSessionService
import com.google.common.util.concurrent.Futures
import com.google.common.util.concurrent.ListenableFuture
import org.json.JSONArray
import kotlin.math.ln
import kotlin.math.pow

/** Odtwarzacz działający w tle: powiadomienie, ekran blokady, słuchawki i Bluetooth obsługuje sesja multimediów. */
class MusicService : MediaSessionService() {
    companion object {
        private val F = doubleArrayOf(31.0, 62.0, 125.0, 250.0, 500.0, 1000.0, 2000.0, 4000.0, 8000.0, 16000.0)
        private var live: MusicService? = null
        private fun prefs(c: Context) = c.getSharedPreferences("music", Context.MODE_PRIVATE)

        fun equalizer(c: Context, gains: String) { prefs(c).edit().putString("eq", gains).apply(); live?.sound() }
        /** Timer snu działa także przy zamkniętym oknie. */
        fun sleep(minutes: Int) { live?.timer(minutes) }

        fun item(id: String): MediaItem? {
            val uri = Library.uri(id) ?: return null; val s = Library.songs[id]
            val m = MediaMetadata.Builder().setIsPlayable(true).setIsBrowsable(false)
            if (s != null) m.setTitle(s.title).setArtist(s.artist).setAlbumTitle(s.album).setArtworkUri(Library.artwork(s.albumId))
            return MediaItem.Builder().setMediaId(id).setUri(uri).setMediaMetadata(m.build()).build()
        }
    }

    private var session: MediaSession? = null
    private var eq: Equalizer? = null
    private var failures = 0
    private val clock = Handler(Looper.getMainLooper())

    override fun onCreate() {
        super.onCreate()
        val player = ExoPlayer.Builder(this)
            .setAudioAttributes(AudioAttributes.Builder().setUsage(C.USAGE_MEDIA).setContentType(C.AUDIO_CONTENT_TYPE_MUSIC).build(), true)
            .setHandleAudioBecomingNoisy(true).setWakeMode(C.WAKE_MODE_LOCAL).build()
        player.addListener(object : Player.Listener {
            override fun onAudioSessionIdChanged(id: Int) { eq?.release(); eq = null; sound() }
            override fun onIsPlayingChanged(on: Boolean) { if (on) { failures = 0; android.util.Log.i("PakerMusic", "Playing " + player.currentMediaItem?.mediaId) } }
            override fun onPlayerError(e: PlaybackException) { // uszkodzony plik nie zatrzymuje całej listy
                android.util.Log.w("PakerMusic", "Playback error " + e.errorCodeName)
                if (++failures < 5 && player.hasNextMediaItem()) { player.seekToNextMediaItem(); player.prepare() }
            }
        })
        val open = PendingIntent.getActivity(this, 0, Intent(this, MainActivity::class.java), PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
        setMediaNotificationProvider(DefaultMediaNotificationProvider.Builder(this).build().apply { setSmallIcon(R.drawable.ic_note) })
        session = MediaSession.Builder(this, player).setSessionActivity(open).setCallback(object : MediaSession.Callback {
            // Sterownik przekazuje tylko numery utworów; adres i opis dopisujemy tutaj.
            override fun onAddMediaItems(s: MediaSession, c: MediaSession.ControllerInfo, items: MutableList<MediaItem>): ListenableFuture<MutableList<MediaItem>> =
                Futures.immediateFuture(items.mapNotNull { item(it.mediaId) }.toMutableList())
        }).build()
        live = this
        sound()
    }

    /** Korektor telefonu ma zwykle 5 pasm: bierzemy wartość z naszych 10 pasm w tym samym miejscu skali. Całość ciszej o największe wzmocnienie. */
    private fun sound() {
        val p = session?.player as? ExoPlayer ?: return
        val g = try { val a = JSONArray(prefs(this).getString("eq", "[]")); DoubleArray(10) { a.optDouble(it, 0.0).coerceIn(-12.0, 12.0) } } catch (_: Exception) { DoubleArray(10) }
        val flat = g.all { it == 0.0 }
        try {
            if (eq == null && !flat && p.audioSessionId != C.AUDIO_SESSION_ID_UNSET) eq = Equalizer(0, p.audioSessionId)
            eq?.let { e ->
                val low = e.bandLevelRange[0].toInt(); val high = e.bandLevelRange[1].toInt()
                for (b in 0 until e.numberOfBands) {
                    val f = (e.getCenterFreq(b.toShort()) / 1000.0).coerceIn(F[0], F[9]); var i = 0
                    while (i < 8 && f > F[i + 1]) i++
                    val x = ln(f / F[i]) / ln(F[i + 1] / F[i]); val db = g[i] + (g[i + 1] - g[i]) * x
                    e.setBandLevel(b.toShort(), (db * 100).toInt().coerceIn(low, high).toShort())
                }
                e.enabled = !flat
            }
        } catch (e: Exception) { android.util.Log.w("PakerMusic", "Equalizer unavailable", e); eq = null }
        p.volume = if (eq == null) 1f else 10.0.pow(-maxOf(0.0, g.max()) / 20).toFloat()
    }

    private fun timer(minutes: Int) {
        clock.removeCallbacksAndMessages(null)
        if (minutes in 1..600) clock.postDelayed({ session?.player?.pause() }, minutes * 60_000L)
    }

    override fun onGetSession(c: MediaSession.ControllerInfo) = session

    override fun onTaskRemoved(rootIntent: Intent?) { val p = session?.player; if (p == null || !p.playWhenReady || p.mediaItemCount == 0) stopSelf() }

    override fun onDestroy() {
        live = null; clock.removeCallbacksAndMessages(null); eq?.release(); eq = null
        session?.run { player.release(); release() }; session = null
        super.onDestroy()
    }
}
