// Cashless Santri overlays: opening title, kartu santri, kasir UI, phone tour with the real app screenshots, limit UI, chips,
// end card and Indonesian subtitles (from the recordings, vo.ts). Everything is HTML above the 3D shots; text stays inside
// the central 80 % of the frame (frame.ts checks it).
import React from "react";
import { staticFile } from "remotion";
import { VO, DUR } from "./vo";
import { A, B, WF, clamp01, smooth } from "./story";

const FONT = "'Poppins','Segoe UI','Helvetica Neue',Arial,'Liberation Sans','DejaVu Sans',sans-serif";
const GREEN = "#1f7a54", DEEP = "#14513a", GOLD = "#ffd36a", RED = "#d8493a";
const logo = staticFile("cashless/shots/logo.png");
const shot = (n: string) => staticFile(`cashless/shots/${n}.png`);

/** 0 -> 1 over `d` s starting at t0, 1 -> 0 over `d` s ending at t1 */
const vis = (t: number, t0: number, t1 = 1e9, d = 0.35) => smooth((t - t0) / d) * (1 - smooth((t - (t1 - d)) / d));
const pop = (t: number, t0: number) => { const u = clamp01((t - t0) / 0.42); return u <= 0 ? 0 : 1 + 0.16 * Math.sin(Math.PI * u) * (1 - u) * 2 - 0.0; };

const Box: React.FC<{ style: React.CSSProperties; children?: React.ReactNode }> = ({ style, children }) => <div style={{ position: "absolute", fontFamily: FONT, ...style }}>{children}</div>;

const Chip: React.FC<{ text: string; t: number; t0: number; t1?: number; left?: number | string; top: number | string; size?: number; bg?: string; icon?: string; right?: boolean }> =
  ({ text, t, t0, t1, left, top, size = 54, bg = GREEN, icon = "✓", right }) => {
    const o = vis(t, t0, t1);
    if (o <= 0.01) return null;
    return (
      <Box style={{ left: right ? undefined : left, right: right ? left : undefined, top, opacity: o, transform: `scale(${(0.9 + 0.1 * o) * pop(t, t0)})`, transformOrigin: "left center", display: "flex", alignItems: "center", gap: 18,
        background: bg, color: "#fff", padding: `${size * 0.26}px ${size * 0.55}px`, borderRadius: size, fontSize: size, fontWeight: 800, border: "5px solid #fff", boxShadow: "0 10px 30px rgba(0,0,0,.28)", whiteSpace: "nowrap" }}>
        <span style={{ background: "#fff", color: bg, width: size * 0.9, height: size * 0.9, borderRadius: "50%", display: "inline-flex", alignItems: "center", justifyContent: "center", fontSize: size * 0.6 }}>{icon}</span>{text}
      </Box>
    );
  };

// ---------- opening ----------
const Opening: React.FC<{ t: number }> = ({ t }) => {
  const o = vis(t, 1.0, 6.6, 0.6);
  return (
    <>
      {o > 0.01 && (
        <Box style={{ left: "50%", top: 118, transform: `translateX(-50%) translateY(${(1 - o) * -24}px) scale(${0.94 + 0.06 * o})`, opacity: o, display: "flex", alignItems: "center", gap: 30,
          background: "rgba(14,70,50,.78)", border: `4px solid ${GOLD}`, borderRadius: 44, padding: "22px 44px 22px 26px", boxShadow: "0 18px 50px rgba(0,0,0,.35)" }}>
          <img src={logo} style={{ width: 120, height: 120, borderRadius: "50%", background: "#fff", border: `5px solid ${GOLD}` }} />
          <div>
            <div style={{ color: GOLD, fontSize: 24, fontWeight: 700, letterSpacing: 4, whiteSpace: "nowrap" }}>PONDOK PESANTREN NURUL HUDA SENTONO KEMBAR</div>
            <div style={{ color: "#fff", fontSize: 92, fontWeight: 900, lineHeight: 1.05, whiteSpace: "nowrap", textShadow: "0 5px 0 rgba(0,0,0,.25)" }}>Cashless Santri</div>
          </div>
        </Box>
      )}
      <Box style={{ inset: 0, background: "#fff7e0", opacity: 1 - smooth(t / 1.1), pointerEvents: "none" }} />
    </>
  );
};

// ---------- kartu santri ----------
const qrCells = (() => { const a: number[] = []; let s = 7; for (let i = 0; i < 21 * 21; i++) { s = (s * 1103515245 + 12345) & 0x7fffffff; a.push(s % 100 < 48 ? 1 : 0); } return a; })();
export const QR: React.FC<{ size: number }> = ({ size }) => {
  const c = size / 21, fin = (x: number, y: number) => (
    <g key={`${x}${y}`}><rect x={x * c} y={y * c} width={7 * c} height={7 * c} fill="#14231c" /><rect x={(x + 1) * c} y={(y + 1) * c} width={5 * c} height={5 * c} fill="#fff" /><rect x={(x + 2) * c} y={(y + 2) * c} width={3 * c} height={3 * c} fill="#14231c" /></g>
  );
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ background: "#fff" }}>
      {qrCells.map((v, i) => { const x = i % 21, y = Math.floor(i / 21); const inF = (x < 8 && y < 8) || (x > 12 && y < 8) || (x < 8 && y > 12); return v && !inF ? <rect key={i} x={x * c} y={y * c} width={c} height={c} fill="#14231c" /> : null; })}
      {fin(0, 0)}{fin(14, 0)}{fin(0, 14)}
    </svg>
  );
};
const Card: React.FC<{ t: number; t0: number; t1: number }> = ({ t, t0, t1 }) => {
  const o = vis(t, t0, t1);
  if (o <= 0.01) return null;
  return (
    <Box style={{ left: 1170, top: 300, width: 590, height: 372, opacity: o, transform: `rotate(${-4 + (1 - o) * 10}deg) scale(${0.85 + 0.15 * o})`, borderRadius: 30, overflow: "hidden", border: "6px solid #fff",
      background: `linear-gradient(135deg, ${DEEP}, #2aa36f)`, boxShadow: "0 24px 60px rgba(0,0,0,.4)", color: "#fff" }}>
      <div style={{ position: "absolute", left: 26, top: 22, display: "flex", alignItems: "center", gap: 16 }}>
        <img src={logo} style={{ width: 82, height: 82, borderRadius: "50%", background: "#fff" }} />
        <div><div style={{ fontSize: 22, letterSpacing: 3, color: GOLD, fontWeight: 700 }}>NURUL HUDA SENTONO KEMBAR</div><div style={{ fontSize: 46, fontWeight: 900 }}>KARTU SANTRI</div></div>
      </div>
      <div style={{ position: "absolute", left: 30, top: 150, fontSize: 54, fontWeight: 900 }}>FAHRI</div>
      <div style={{ position: "absolute", left: 30, top: 222, fontSize: 28, fontWeight: 600, color: "#d9f5e4" }}>Kelas VII A</div>
      <div style={{ position: "absolute", left: 30, top: 270, fontSize: 24, fontWeight: 700, color: GOLD, letterSpacing: 2 }}>SALDO · RIWAYAT · BATAS HARIAN</div>
      <div style={{ position: "absolute", right: 26, top: 110, padding: 10, background: "#fff", borderRadius: 14 }}><QR size={190} /></div>
    </Box>
  );
};

// ---------- kasir ----------
const Kasir: React.FC<{ t: number; t0: number; t1: number; tOk: number; tSaldo: number }> = ({ t, t0, t1, tOk, tSaldo }) => {
  const o = vis(t, t0, t1);
  if (o <= 0.01) return null;
  const ok = t >= tOk, row = (a: string, b: string, bold = false) => <div style={{ display: "flex", justifyContent: "space-between", fontSize: 32, fontWeight: bold ? 900 : 600, padding: "8px 0" }}><span>{a}</span><span>{b}</span></div>;
  return (
    <Box style={{ left: 1160, top: 190, width: 600, opacity: o, transform: `translateY(${(1 - o) * 30}px)`, background: "#fff", borderRadius: 30, border: `6px solid ${GREEN}`, boxShadow: "0 24px 60px rgba(0,0,0,.4)", overflow: "hidden", color: "#173a2b" }}>
      <div style={{ background: GREEN, color: "#fff", fontSize: 34, fontWeight: 800, padding: "16px 26px", letterSpacing: 2 }}>KASIR KANTIN · PINDAI KARTU</div>
      <div style={{ padding: "18px 26px 24px" }}>
        {!ok ? (
          <div style={{ position: "relative", height: 270, display: "flex", alignItems: "center", justifyContent: "center" }}>
            <div style={{ position: "relative", width: 230, height: 230, border: `6px dashed ${GREEN}`, borderRadius: 24, display: "flex", alignItems: "center", justifyContent: "center" }}>
              <QR size={170} />
              <div style={{ position: "absolute", left: 0, right: 0, top: `${10 + 80 * Math.abs(Math.sin(t * 3))}%`, height: 6, background: RED, boxShadow: `0 0 18px ${RED}` }} />
            </div>
          </div>
        ) : (
          <div>
            {row("Roti", "Rp4.000")}{row("Susu", "Rp3.000")}
            <div style={{ borderTop: "3px solid #cfe5d8", margin: "6px 0" }} />
            {row("Total", "Rp7.000", true)}
            {t >= tSaldo && row("Saldo Fahri", "Rp408.000 → Rp401.000")}
            <div style={{ marginTop: 14, textAlign: "center", fontSize: 40, fontWeight: 900, color: "#fff", background: "#2aa36f", borderRadius: 18, padding: "14px 0", transform: `scale(${pop(t, tOk)})` }}>✓ Berhasil dibayar</div>
          </div>
        )}
      </div>
    </Box>
  );
};

// ---------- limit ----------
const Limit: React.FC<{ t: number; t0: number; t1: number }> = ({ t, t0, t1 }) => {
  const o = vis(t, t0, t1);
  if (o <= 0.01) return null;
  const k = smooth((t - t0 - 0.3) / 0.9);
  return (
    <Box style={{ left: 1170, top: 260, width: 580, opacity: o, transform: `translateY(${(1 - o) * 30}px)`, background: "#fff", borderRadius: 30, border: `6px solid ${RED}`, boxShadow: "0 24px 60px rgba(0,0,0,.4)", overflow: "hidden", color: "#3a1a14" }}>
      <div style={{ background: RED, color: "#fff", fontSize: 34, fontWeight: 800, padding: "16px 26px", letterSpacing: 2 }}>BATAS JAJAN HARIAN</div>
      <div style={{ padding: "22px 26px 28px" }}>
        <div style={{ fontSize: 30, fontWeight: 700 }}>Fahri · hari ini</div>
        <div style={{ margin: "16px 0", height: 38, background: "#f3dcd6", borderRadius: 20, overflow: "hidden" }}><div style={{ width: `${100 * k}%`, height: "100%", background: `linear-gradient(90deg,#f0a43a,${RED})` }} /></div>
        <div style={{ fontSize: 44, fontWeight: 900 }}>Rp20.000 <span style={{ fontSize: 30, fontWeight: 600 }}>/ Rp20.000</span></div>
        <div style={{ marginTop: 14, fontSize: 34, fontWeight: 900, color: RED, transform: `scale(${pop(t, t0 + 1.1)})`, transformOrigin: "left" }}>🔒 Batas harian tercapai</div>
      </div>
    </Box>
  );
};

// ---------- phone tour (real app screenshots) ----------
const TOUR: [number, string, string][] = [
  [92.4, "home", "Beranda wali santri"], [95.8, "topup", "Isi saldo dari rumah"], [98.0, "bayar", "Bayar online / QRIS"], [100.0, "anak", "Lihat riwayat belanja"],
  [101.7, "akun", "Atur batas jajan harian"], [104.1, "tagihan", "Bayar tagihan & SPP"], [106.1, "home", "Semuanya terpantau"],
];
const Phone: React.FC<{ t: number; t0: number; t1: number }> = ({ t, t0, t1 }) => {
  const o = vis(t, t0, t1, 0.5);
  if (o <= 0.01) return null;
  let cur = 0;
  TOUR.forEach((s, i) => { if (t >= s[0]) cur = i; });
  const W = 372, H = 780;
  return (
    <>
      <Box style={{ left: 1190, top: 150, width: W, height: H, opacity: o, transform: `translateY(${(1 - o) * 40}px) rotate(2deg)`, borderRadius: 46, border: "12px solid #14231c", background: "#14231c", boxShadow: "0 30px 70px rgba(0,0,0,.5)", overflow: "hidden" }}>
        {TOUR.map((s, i) => {
          const on = i === cur ? smooth((t - s[0]) / 0.35) : (i === cur - 1 ? 1 - smooth((t - TOUR[cur][0]) / 0.35) : 0);
          return on > 0.01 ? <img key={i} src={shot(s[1])} style={{ position: "absolute", left: 0, top: 0, width: "100%", height: "100%", objectFit: "cover", objectPosition: "top", opacity: on }} /> : null;
        })}
      </Box>
      <Box style={{ left: 1190 - 20, top: 165, opacity: o, transform: "translateX(-100%)", whiteSpace: "nowrap" }} >
        <div style={{ fontSize: 40, fontWeight: 800, color: "#fff", background: GREEN, padding: "12px 30px", borderRadius: 40, border: "4px solid #fff", boxShadow: "0 8px 24px rgba(0,0,0,.3)" }}>{TOUR[cur][2]}</div>
      </Box>
    </>
  );
};

// ---------- end ----------
const TAGS: [number, string][] = [[132.5, "Jajan lebih praktis"], [133.95, "Transaksi lebih terpantau"], [136.05, "Santri nyaman"], [137.3, "Orang tua tenang"], [138.05, "Pesantren semakin maju"]];
const End: React.FC<{ t: number }> = ({ t }) => {
  const t0 = WF(16, /^Cashless/);
  const o = vis(t, t0, DUR + 1, 0.6);
  let tag = "";
  TAGS.forEach(([ts, s]) => { if (t >= ts) tag = s; });
  const tagT = TAGS.filter(([ts]) => t >= ts).slice(-1)[0]?.[0] ?? 0;
  const benefits: [number, string][] = [[WF(16, /^uang$/), "Kurangi risiko kehilangan uang tunai"], [WF(16, /^permudah/), "Permudah transaksi"], [WF(16, /^kendalikan/), "Kendalikan pengeluaran"], [WF(16, /^pantau/), "Pantau aktivitas belanja"]];
  return (
    <>
      {benefits.map(([ts, s], i) => <Chip key={i} text={s} t={t} t0={ts} t1={t0 - 0.1} left={i % 2 ? 1010 : 190} top={125 + Math.floor(i / 2) * 92} size={36} icon="✓" />)}
      {o > 0.01 && (
        <Box style={{ left: "50%", top: 140, transform: `translateX(-50%) scale(${0.94 + 0.06 * o})`, opacity: o, display: "flex", alignItems: "center", gap: 28, background: "rgba(14,70,50,.8)", border: `4px solid ${GOLD}`, borderRadius: 40, padding: "20px 40px 20px 24px", boxShadow: "0 18px 50px rgba(0,0,0,.35)" }}>
          <img src={logo} style={{ width: 130, height: 130, borderRadius: "50%", background: "#fff", border: `5px solid ${GOLD}` }} />
          <div>
            <div style={{ color: "#fff", fontSize: 90, fontWeight: 900, lineHeight: 1.05 }}>Cashless Santri</div>
            <div style={{ color: GOLD, fontSize: 28, fontWeight: 700, letterSpacing: 3 }}>PONDOK PESANTREN NURUL HUDA SENTONO KEMBAR</div>
            <div style={{ color: "#d9f5e4", fontSize: 28, fontWeight: 600, height: 40, marginTop: 4, opacity: tag ? smooth((t - tagT) / 0.3) : 0 }}>{tag}</div>
          </div>
        </Box>
      )}
    </>
  );
};

// ---------- subtitles ----------
const WHO: Record<string, string> = { NARATOR: "#2f6f9f", FAHRI: "#2aa36f", "PAK KARIM": "#b5653f", "USTAZ HASAN": "#1d6b4b", IBU: "#c0487a" };
const LABEL: Record<string, string> = { NARATOR: "Narator", FAHRI: "Fahri", "PAK KARIM": "Pak Karim", "USTAZ HASAN": "Ustaz Hasan", IBU: "Ibu" };
const Subs: React.FC<{ t: number }> = ({ t }) => {
  const c = VO.find((v) => t >= v.t0 - 0.05 && t <= v.t1 + 0.2);
  if (!c) return null;
  const o = Math.min(smooth((t - c.t0 + 0.05) / 0.12), 1 - smooth((t - c.t1 - 0.05) / 0.15));
  return (
    <Box style={{ left: "50%", bottom: 122, transform: "translateX(-50%)", maxWidth: 1500, opacity: o, textAlign: "center" }}>
      <span style={{ display: "inline-block", background: "rgba(10,25,20,.78)", color: "#fff", fontSize: 40, fontWeight: 600, lineHeight: 1.3, padding: "10px 28px 12px", borderRadius: 22, boxShadow: "0 6px 20px rgba(0,0,0,.35)" }}>
        <span style={{ background: WHO[c.who], color: "#fff", fontSize: 26, fontWeight: 800, padding: "3px 14px", borderRadius: 14, marginRight: 14, verticalAlign: "middle" }}>{LABEL[c.who]}</span>{c.text}
      </span>
    </Box>
  );
};

export const Overlay: React.FC<{ f: number }> = ({ f }) => {
  const t = f / 30;
  const fade = smooth((DUR - t) / 0.9);
  return (
    <>
      <Opening t={t} />
      <Card t={t} t0={A(7) + 1.0} t1={B(7) + 0.4} />
      <Chip text="Cukup bawa kartu santri" t={t} t0={A(7) + 1.4} t1={B(7) + 0.4} left={1170} top={720} size={44} icon="💳" />
      <Kasir t={t} t0={A(9) + 0.2} t1={A(10) - 0.2} tOk={WF(9, /^Transaksi/)} tSaldo={WF(9, /^Saldo/)} />
      <Chip text="Tanpa uang tunai" t={t} t0={WF(10, /^tidak$/)} t1={A(11) - 0.1} left={1180} top={250} size={56} />
      <Chip text="Tanpa PIN" t={t} t0={WF(10, /^memasukkan/)} t1={A(11) - 0.1} left={1180} top={400} size={56} />
      <Chip text="Tanpa kembalian" t={t} t0={WF(10, /^menunggu/)} t1={A(11) - 0.1} left={1180} top={550} size={56} />
      <Chip text="Pesan: 10 roti" t={t} t0={A(11) + 0.8} t1={A(12) - 0.1} left={1180} top={300} size={52} icon="🍞" />
      <Limit t={t} t0={A(12) + 0.2} t1={A(13) - 0.1} />
      <Chip text="Ibu memantau dari rumah" t={t} t0={WF(13, /^Ibu/)} t1={B(13) + 0.3} left={1130} top={260} size={46} icon="📱" />
      <Phone t={t} t0={A(14) - 0.4} t1={B(14) + 0.5} />
      <Chip text="HEMAT" t={t} t0={WF(15, /^hemat/)} t1={B(15) + 0.3} left={420} top={150} size={56} />
      <Chip text="DISIPLIN" t={t} t0={WF(15, /^disiplin/)} t1={B(15) + 0.3} left={780} top={150} size={56} />
      <Chip text="BERTANGGUNG JAWAB" t={t} t0={WF(15, /^bertanggung/)} t1={B(15) + 0.3} left={1190} top={150} size={56} />
      <End t={t} />
      <Subs t={t} />
      <Box style={{ inset: 0, background: "#0a1914", opacity: 1 - fade, pointerEvents: "none" }} />
    </>
  );
};
