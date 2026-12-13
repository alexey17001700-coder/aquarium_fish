/* recorder.js — запись canvas.captureStream() в WebM через MediaRecorder.
   Без библиотек. Только то, что есть в браузере. */
(function (global) {
  "use strict";

  function pickMime() {
    var cands = [
      "video/webm;codecs=vp9",
      "video/webm;codecs=vp8",
      "video/webm"
    ];
    if (typeof MediaRecorder === "undefined") return null;
    for (var i = 0; i < cands.length; i++) {
      if (MediaRecorder.isTypeSupported(cands[i])) return cands[i];
    }
    return null;
  }

  function start(canvas, opts) {
    opts = opts || {};
    var seconds = opts.seconds || 10;
    var fps = opts.fps || 60;
    var bitrate = opts.bitrate || 12000000;
    var filename = opts.filename || "capture.webm";
    var onState = opts.onState || function () {};

    if (typeof MediaRecorder === "undefined" || !canvas.captureStream) {
      onState("запись не поддерживается браузером");
      return null;
    }

    var mime = pickMime();
    if (!mime) { onState("нет поддержки codecs webm"); return null; }

    var stream = canvas.captureStream(fps);
    var rec;
    try {
      rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: bitrate });
    } catch (e) {
      onState("MediaRecorder: " + e.message);
      return null;
    }

    var chunks = [];
    rec.ondataavailable = function (e) {
      if (e.data && e.data.size > 0) chunks.push(e.data);
    };

    rec.onstop = function () {
      var blob = new Blob(chunks, { type: mime });
      var url = URL.createObjectURL(blob);
      var a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
      onState("готово · " + (blob.size / 1048576).toFixed(1) + " МБ · " + filename);
    };

    rec.onerror = function (e) { onState("ошибка записи: " + e.error); };

    rec.start();
    onState("● запись " + seconds + " c · " + fps + " fps · " + mime);

    var t = setInterval(function () {
      onState("● запись… " + ((Date.now() - t0) / 1000).toFixed(1) + " c");
    }, 250);
    var t0 = Date.now();

    setTimeout(function () {
      clearInterval(t);
      if (rec.state !== "inactive") rec.stop();
      stream.getTracks().forEach(function (tr) { tr.stop(); });
    }, seconds * 1000);

    return rec;
  }

  global.AquariumRecorder = { start: start };
})(window);