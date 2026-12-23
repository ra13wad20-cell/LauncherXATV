package com.novatv.launcher.data

import java.io.BufferedReader
import java.io.InputStreamReader
import java.net.Inet4Address
import java.net.NetworkInterface
import java.net.ServerSocket
import java.net.Socket
import java.security.SecureRandom
import java.util.concurrent.Executors

/**
 * Ultra-lightweight embedded Wi-Fi HTTP server inside XA TV.
 * Scanning the QR code on any phone on the same Wi-Fi opens a full RTL mobile remote
 * directly in the phone's browser — zero extra apps or internet required.
 */
class PhoneRemoteServer(
    private val port: Int = 8765,
    initialToken: String? = null,
    private val onCommand: (String) -> Unit,
    private val onPhoneConnected: () -> Unit,
) {
    private val executor = Executors.newCachedThreadPool()
    private val random = SecureRandom()
    private var serverSocket: ServerSocket? = null
    @Volatile private var running = false

    @Volatile var token: String = normalizeToken(initialToken).takeIf { isValidToken(it) } ?: generateToken()
        private set

    fun start(): Boolean {
        if (running) return true
        return runCatching {
            val socket = ServerSocket(port)
            socket.reuseAddress = true
            serverSocket = socket
            running = true
            executor.execute { acceptLoop(socket) }
            true
        }.getOrDefault(false)
    }

    fun stop() {
        running = false
        runCatching { serverSocket?.close() }
        serverSocket = null
    }

    fun regenerateToken(): String {
        token = generateToken()
        return token
    }

    fun setCustomToken(raw: String): Boolean {
        val cleaned = normalizeToken(raw)
        if (!isValidToken(cleaned)) return false
        token = cleaned
        return true
    }

    fun getBaseUrl(): String {
        val ip = getLocalIpAddress() ?: "192.168.1.100"
        return "http://$ip:$port"
    }

    fun getRemoteUrl(): String = "${getBaseUrl()}/?t=$token"

    private fun acceptLoop(server: ServerSocket) {
        while (running) {
            val client = runCatching { server.accept() }.getOrNull() ?: break
            executor.execute { handleClient(client) }
        }
    }

    private fun handleClient(socket: Socket) {
        runCatching {
            socket.soTimeout = 5000
            val reader = BufferedReader(InputStreamReader(socket.getInputStream()))
            val requestLine = reader.readLine() ?: return
            val parts = requestLine.split(" ")
            val method = parts.getOrNull(0) ?: "GET"
            val path = parts.getOrNull(1) ?: "/"

            // Drain headers
            while (true) {
                val line = reader.readLine() ?: break
                if (line.isEmpty()) break
            }

            val query = path.substringAfter("?", "")
            val params = query.split("&").mapNotNull {
                val kv = it.split("=", limit = 2)
                if (kv.size == 2) kv[0] to kv[1] else null
            }.toMap()

            val providedToken = normalizeToken(params["t"])
            val cleanPath = path.substringBefore("?")

            val out = socket.getOutputStream()
            when {
                cleanPath == "/" && method == "GET" -> {
                    if (providedToken != token) {
                        val errorMsg = if (providedToken.isNotEmpty()) "الكود غير صحيح، تأكد من كتابة نفس كود التلفاز" else ""
                        val html = buildPairingEntryHtml(errorMsg).toByteArray(Charsets.UTF_8)
                        writeHttp(out, "200 OK", "text/html; charset=utf-8", html)
                    } else {
                        onPhoneConnected()
                        val html = buildMobileRemoteHtml(token).toByteArray(Charsets.UTF_8)
                        writeHttp(out, "200 OK", "text/html; charset=utf-8", html)
                    }
                }
                cleanPath == "/cmd" -> {
                    val cmd = params["c"].orEmpty()
                    if (providedToken != token || cmd !in ALLOWED_COMMANDS) {
                        val body = """{"ok":false}""".toByteArray(Charsets.UTF_8)
                        writeHttp(out, "403 Forbidden", "application/json", body)
                    } else {
                        onPhoneConnected()
                        val extra = when (cmd) {
                            "mouse_move" -> "${params["dx"] ?: "0"},${params["dy"] ?: "0"}"
                            "key_text" -> runCatching {
                                java.net.URLDecoder.decode(params["v"].orEmpty(), "UTF-8")
                            }.getOrDefault("")
                            else -> ""
                        }
                        onCommand(if (extra.isNotEmpty()) "$cmd:$extra" else cmd)
                        val body = """{"ok":true}""".toByteArray(Charsets.UTF_8)
                        writeHttp(out, "200 OK", "application/json", body)
                    }
                }
                else -> {
                    val body = "Not found".toByteArray(Charsets.UTF_8)
                    writeHttp(out, "404 Not Found", "text/plain", body)
                }
            }
            out.flush()
        }
        runCatching { socket.close() }
    }

    private fun writeHttp(
        out: java.io.OutputStream,
        status: String,
        contentType: String,
        body: ByteArray,
    ) {
        val headers = buildString {
            append("HTTP/1.1 $status\r\n")
            append("Content-Type: $contentType\r\n")
            append("Content-Length: ${body.size}\r\n")
            append("Cache-Control: no-store\r\n")
            append("Connection: close\r\n\r\n")
        }.toByteArray(Charsets.UTF_8)
        out.write(headers)
        out.write(body)
    }

    private fun generateToken(): String {
        val chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
        return buildString {
            repeat(6) {
                append(chars[random.nextInt(chars.length)])
            }
        }
    }

    private fun getLocalIpAddress(): String? {
        return runCatching {
            val interfaces = NetworkInterface.getNetworkInterfaces() ?: return null
            for (iface in interfaces) {
                if (!iface.isUp || iface.isLoopback) continue
                for (addr in iface.inetAddresses) {
                    if (!addr.isLoopbackAddress && addr is Inet4Address) {
                        return addr.hostAddress
                    }
                }
            }
            null
        }.getOrNull()
    }

    companion object {
        private val TOKEN_REGEX = Regex("^[A-Z0-9_-]{3,16}$")

        fun normalizeToken(raw: String?): String =
            raw.orEmpty().uppercase().trim().replace(" ", "")

        fun isValidToken(token: String): Boolean = TOKEN_REGEX.matches(token)

        private val ALLOWED_COMMANDS = setOf(
            "up", "down", "left", "right", "ok",
            "back", "home", "settings", "files",
            "vol_up", "vol_down", "brightness",
            "mouse_move", "mouse_click",
            "key_text", "key_backspace", "key_enter",
        )
    }
}

private fun buildPairingEntryHtml(errorMsg: String): String = """
<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1"/>
<title>ربط ريموت XA TV</title>
<style>
*{box-sizing:border-box}
body{margin:0;min-height:100vh;background:#0a0e1a;color:#fff;font-family:system-ui,-apple-system,sans-serif;display:flex;align-items:center;justify-content:center;padding:20px}
.card{width:100%;max-width:340px;background:#12192b;border:1px solid rgba(255,255,255,.12);border-radius:24px;padding:24px}
h1{margin:0 0 6px;font-size:20px;font-weight:800}
p{margin:0 0 18px;font-size:13px;color:#9eb0cf}
input{width:100%;padding:14px;border-radius:14px;border:1px solid rgba(255,255,255,.18);background:rgba(0,0,0,.4);color:#fff;font-size:20px;font-weight:800;text-align:center;letter-spacing:2px;text-transform:uppercase;outline:none}
button{width:100%;margin-top:12px;padding:14px;border:none;border-radius:14px;background:#ffb02e;color:#0a0e1a;font-size:15px;font-weight:800}
.err{margin-top:10px;color:#fca5a5;font-size:12px;font-weight:700;text-align:center}
</style>
</head>
<body>
<form class="card" method="GET" action="/">
  <h1>ريموت XA TV</h1>
  <p>أدخل رمز التلفاز الذي اخترته (مثل RY666)</p>
  <input name="t" dir="ltr" placeholder="ry666" maxlength="16" autocomplete="off" required/>
  <button type="submit">اتصال بالتلفاز</button>
  ${if (errorMsg.isNotEmpty()) "<div class=\"err\">$errorMsg</div>" else ""}
</form>
</body>
</html>
""".trimIndent()

private fun buildMobileRemoteHtml(token: String): String = """
<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no"/>
<title>ريموت XA TV</title>
<style>
*{box-sizing:border-box;-webkit-tap-highlight-color:transparent}
body{margin:0;min-height:100vh;background:#0a0e1a;color:#fff;font-family:system-ui,-apple-system,sans-serif;padding:16px;display:flex;flex-direction:column;justify-content:space-between}
.top{display:flex;justify-content:space-between;align-items:center;margin-bottom:12px}
.title{font-size:17px;font-weight:800}
.badge{font-size:11px;font-weight:700;padding:4px 10px;border-radius:99px;background:rgba(16,185,129,.18);color:#6ee7b7}
.tabs{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;padding:4px;border-radius:14px;background:#12192b;border:1px solid rgba(255,255,255,.1);margin-bottom:14px}
.tab{height:38px;border:none;border-radius:10px;background:none;color:#9eb0cf;font-size:13px;font-weight:700}
.tab.active{background:#ffb02e;color:#0a0e1a}
.pane{display:none}.pane.active{display:block}
.dpad{position:relative;width:236px;height:236px;margin:12px auto;border-radius:50%;background:#12192b;border:1px solid rgba(255,255,255,.12);display:flex;align-items:center;justify-content:center}
.dir{position:absolute;background:none;border:none;color:#fff;font-size:26px;font-weight:700;width:62px;height:62px;border-radius:18px}
.dir:active{background:rgba(255,255,255,.18);transform:scale(.92)}
.up{top:8px;left:50%;transform:translateX(-50%)}
.down{bottom:8px;left:50%;transform:translateX(-50%)}
.right{right:8px;top:50%;transform:translateY(-50%)}
.left{left:8px;top:50%;transform:translateY(-50%)}
.ok{width:92px;height:92px;border-radius:50%;border:none;background:#fff;color:#0a0e1a;font-size:20px;font-weight:900}
.pad{width:100%;height:220px;border-radius:24px;background:#12192b;border:1px solid rgba(255,255,255,.15);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;touch-action:none;color:#cbd5e1;font-size:13px;font-weight:700}
.kbox{background:#12192b;border:1px solid rgba(255,255,255,.12);border-radius:18px;padding:14px}
.kinput{width:100%;padding:12px;border-radius:12px;border:1px solid rgba(255,255,255,.18);background:rgba(0,0,0,.45);color:#fff;font-size:15px;outline:none}
.kbtn{width:100%;margin-top:10px;padding:12px;border:none;border-radius:12px;background:#ffb02e;color:#0a0e1a;font-size:14px;font-weight:800}
.row3{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:10px}
.row4{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-top:12px}
.btn{height:48px;border-radius:14px;background:#12192b;border:1px solid rgba(255,255,255,.1);color:#fff;font-size:12px;font-weight:700}
.btn:active{background:rgba(255,255,255,.18);transform:scale(.95)}
.white{background:#fff;color:#0a0e1a;font-weight:800}
.volwrap{display:grid;grid-template-columns:1fr auto;gap:8px;margin-top:10px}
.vol{display:flex;align-items:center;justify-content:space-between;background:#12192b;border:1px solid rgba(255,255,255,.1);border-radius:14px;padding:4px 6px;height:48px}
.vbtn{width:46px;height:36px;border-radius:10px;border:none;background:rgba(255,255,255,.1);color:#fff;font-size:20px;font-weight:700}
.amber{color:#ffb02e}
.msg{text-align:center;font-size:11px;color:#9eb0cf;min-height:16px;margin-top:8px}
</style>
</head>
<body>
<div>
  <div class="top"><span class="title">ريموت XA TV</span><span class="badge">متصل</span></div>
  <div class="tabs">
    <button class="tab active" onclick="tab('dpad',this)">أزرار</button>
    <button class="tab" onclick="tab('mouse',this)">ماوس</button>
    <button class="tab" onclick="tab('kb',this)">كيبورد</button>
  </div>
</div>
<div>
  <div id="p-dpad" class="pane active">
    <div class="dpad">
      <button class="dir up" onclick="send('up','أعلى')">▲</button>
      <button class="dir down" onclick="send('down','أسفل')">▼</button>
      <button class="dir right" onclick="send('right','يمين')">▶</button>
      <button class="dir left" onclick="send('left','يسار')">◀</button>
      <button class="ok" onclick="send('ok','موافق')">OK</button>
    </div>
  </div>
  <div id="p-mouse" class="pane">
    <div class="pad" id="pad"><div>حرّك إصبعك هنا لتحريك الماوس</div><div style="font-size:11px;color:#9eb0cf">المس مرة واحدة للنقر</div></div>
    <div style="margin-top:10px"><button class="btn white" style="width:100%" onclick="send('mouse_click','نقر')">نقر (Click)</button></div>
  </div>
  <div id="p-kb" class="pane">
    <div class="kbox">
      <input id="txt" class="kinput" placeholder="اكتب النص للتلفاز..."/>
      <button class="kbtn" onclick="sendText()">إرسال النص</button>
    </div>
    <div class="row3">
      <button class="btn" onclick="send('key_backspace','مسح')">مسح</button>
      <button class="btn" onclick="sendRaw('key_text',' ','مسافة')">مسافة</button>
      <button class="btn white" onclick="send('key_enter','إدخال')">إدخال</button>
    </div>
  </div>
</div>
<div>
  <div class="row4">
    <button class="btn" onclick="send('back','رجوع')">رجوع</button>
    <button class="btn amber" onclick="send('home','الرئيسية')">الرئيسية</button>
    <button class="btn" onclick="send('settings','الإعدادات')">الإعدادات</button>
    <button class="btn amber" onclick="send('files','الملفات')">الملفات</button>
  </div>
  <div class="volwrap">
    <div class="vol">
      <button class="vbtn" onclick="send('vol_down','خفض الصوت')">−</button>
      <span style="font-size:12px;font-weight:700">الصوت</span>
      <button class="vbtn" onclick="send('vol_up','رفع الصوت')">+</button>
    </div>
    <button class="btn amber" style="padding:0 16px" onclick="send('brightness','السطوع')">السطوع</button>
  </div>
  <div class="msg" id="msg">اختر: أزرار، ماوس، أو كيبورد</div>
</div>
<script>
const T='$token';
function tab(id,el){
  document.querySelectorAll('.pane').forEach(p=>p.classList.remove('active'));
  document.querySelectorAll('.tab').forEach(t=>t.classList.remove('active'));
  document.getElementById('p-'+id).classList.add('active');
  el.classList.add('active');
}
function send(c,label){
  if(navigator.vibrate)navigator.vibrate(14);
  if(label)document.getElementById('msg').textContent='تم الإرسال: '+label;
  fetch('/cmd?t='+encodeURIComponent(T)+'&c='+encodeURIComponent(c),{method:'POST'}).catch(()=>{});
}
function sendRaw(c,v,label){
  document.getElementById('msg').textContent='تم الإرسال: '+label;
  fetch('/cmd?t='+encodeURIComponent(T)+'&c='+c+'&v='+encodeURIComponent(v),{method:'POST'}).catch(()=>{});
}
function sendText(){
  const el=document.getElementById('txt');
  if(!el.value)return;
  sendRaw('key_text',el.value,'إرسال نص');
  el.value='';
}
const pad=document.getElementById('pad');
let lp=null,moved=false,px=0,py=0,tm=null;
function flush(){
  tm=null;
  if(px||py){
    fetch('/cmd?t='+encodeURIComponent(T)+'&c=mouse_move&dx='+Math.round(px*1.7)+'&dy='+Math.round(py*1.7),{method:'POST'}).catch(()=>{});
    px=0;py=0;
  }
}
pad.addEventListener('pointerdown',e=>{lp={x:e.clientX,y:e.clientY};moved=false;pad.setPointerCapture&&pad.setPointerCapture(e.pointerId)});
pad.addEventListener('pointermove',e=>{if(!lp)return;const dx=e.clientX-lp.x,dy=e.clientY-lp.y;if(Math.abs(dx)>1.5||Math.abs(dy)>1.5)moved=true;lp={x:e.clientX,y:e.clientY};px+=dx;py+=dy;if(!tm)tm=setTimeout(flush,32)});
pad.addEventListener('pointerup',()=>{if(tm){clearTimeout(tm);flush()}if(lp&&!moved)send('mouse_click','نقر');lp=null});
</script>
</body>
</html>
""".trimIndent()
