package io.github.jkusa87art.music

import android.content.ContentProvider
import android.content.ContentValues
import android.content.Context
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Binder
import android.os.ParcelFileDescriptor
import android.os.Process
import org.json.JSONObject
import java.io.File

/** Listy, ulubione i ustawienia dla programu Całe Twoje Wideo i Muzyka. Odczyta je tylko program podpisany kluczem Paker. */
class Przenies : ContentProvider() {
    companion object {
        private const val NAME = "przenies.json"
        /** [page] to dane interfejsu (klucze „mu-”). Zapis przez plik obok, żeby odczyt nigdy nie trafił na połowę. */
        @Synchronized fun keep(c: Context, page: String) {
            try {
                val o = JSONObject().put("page", JSONObject(page)).put("plays", MusicService.plays(c)).toString()
                val t = File(c.filesDir, "$NAME.tmp"); t.writeText(o); t.renameTo(File(c.filesDir, NAME))
            } catch (e: Exception) { android.util.Log.w("PakerMusic", "Keep failed", e) }
        }
    }
    override fun onCreate() = true
    override fun openFile(uri: Uri, mode: String): ParcelFileDescriptor {
        val c = context!!
        if (mode != "r" || uri.path != "/dane" || c.packageManager.checkSignatures(Binder.getCallingUid(), Process.myUid()) != PackageManager.SIGNATURE_MATCH) throw SecurityException("Not allowed")
        return ParcelFileDescriptor.open(File(c.filesDir, NAME), ParcelFileDescriptor.MODE_READ_ONLY)
    }
    override fun query(u: Uri, p: Array<out String>?, s: String?, a: Array<out String>?, o: String?) = null
    override fun getType(u: Uri) = "application/json"
    override fun insert(u: Uri, v: ContentValues?) = null
    override fun delete(u: Uri, s: String?, a: Array<out String>?) = 0
    override fun update(u: Uri, v: ContentValues?, s: String?, a: Array<out String>?) = 0
}
