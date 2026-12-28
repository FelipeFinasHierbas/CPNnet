#!/usr/bin/env python3
"""Grilla de diciembre 2026 para partners (13 piezas). Contenido basado en sitios y blogs de las marcas.
Salida: ../v8-diciembre/{1080x1350,1080x1920}/ + grilla-diciembre.png   Uso: python3 build_dic.py [n ...]"""
import re, sys, random
from playwright.sync_api import sync_playwright
from PIL import Image
import build_nov2 as n
import build_rr3 as r3
import build_rr as rr
import build as b1

n.MES = "Diciembre"
OUT = n.ROOT / "v8-diciembre"
for d in ("1080x1350", "1080x1920"): (OUT / d).mkdir(parents=True, exist_ok=True)
D = {
 "sophos_costo": dict(marca="sophos", q="¿Cuánto cuesta recuperarse de un <span class='hl'>ransomware</span>?", pos="State of Ransomware 2026",
   ctx="Informe global de Sophos 2026, con 2.158 organizaciones de 17 países, incluido Chile.",
   b=["Costo medio de recuperación: US$ 1,7 millones por incidente", "Mediana del rescate pagado: US$ 769.000", "48% de las organizaciones pagó el rescate para recuperar sus datos"], entrada="Revisión de identidades, firewall y respuesta"),
 "vicarius_prio": dict(marca="vicarius", q="¿Qué vulnerabilidad corrige <span class='hl'>primero</span>?", pos="Priorización de vulnerabilidades",
   ctx="vScore de Vicarius ordena los hallazgos para empezar por lo que más riesgo representa.",
   b=["vScore pondera explotabilidad, criticidad del activo y estado de weaponización", "Suma señales como EPSS y CISA KEV", "Corrige con parche, script o protección sin parche"], entrada="Assessment de remediación", seed=35),
 "safetica_byod": dict(marca="safetica", q="¿Qué pasa con los datos en los <span class='hl'>equipos personales</span>?", pos="BYOD y trabajo remoto",
   ctx="Safetica advierte que los equipos personales son difíciles de mantener parchados y que monitorearlos choca con la privacidad.",
   b=["Política clara: dispositivos aprobados y reglas de uso de los datos", "Separar datos personales y corporativos, y definir qué pasa al salir el colaborador", "Cifrado, MFA y MDM, con Zero Trust revisando la salud del dispositivo"], entrada="DLP/Insider Risk Assessment"),
 "action1_anillos": dict(marca="action1", q="¿Cómo despliega parches sin arriesgar <span class='hl'>toda la flota</span>?", pos="Anillos de actualización",
   ctx="Action1 organiza los equipos en anillos secuenciales para desplegar los parches por fases y no todos a la vez.",
   b=["Primero un grupo de prueba; después, el resto de los equipos", "Cada anillo avanza según el éxito de la instalación", "Reinicios configurables, con aviso y tiempo para guardar el trabajo"], entrada="Assessment de patch compliance"),
 "segura_audit": dict(marca="segura", q="¿Puede demostrar <span class='hl'>quién hizo qué</span> con las cuentas privilegiadas?", pos="Auditoría de accesos privilegiados",
   ctx="Segura registra las sesiones privilegiadas y rota las credenciales de forma automática.",
   b=["Sesiones privilegiadas grabadas, con video y registro de teclas", "Rotación automática de credenciales en equipos, servicios y aplicaciones", "Reportes de auditoría para marcos como PCI DSS, ISO 27001 y NIST"], entrada="PAM Assessment", seed=5),
 "kriptos_dlp": dict(marca="kriptos", q="¿Su DLP sabe qué documentos son <span class='hl'>realmente sensibles</span>?", pos="Clasificación para DLP",
   ctx="Kriptos no reemplaza a Microsoft Purview: le entrega la clasificación que necesita para funcionar.",
   b=["Etiqueta cada archivo según su riesgo y su contexto de negocio, no solo por datos personales", "Alimenta a sus herramientas DLP y CASB con esa clasificación", "Acciones graduadas: bloquear, pedir justificación o registrar"], entrada="Data Discovery Assessment"),
 "seceon_cumplimiento": dict(marca="seceon", q="¿Cómo reporta un <span class='hl'>MSSP</span> el cumplimiento de cada cliente?", pos="Cumplimiento para MSSP",
   ctx="Seceon incorpora el cumplimiento a su plataforma de seguridad, a partir de los datos del SIEM.",
   b=["aiCompliance CMX360 mapea controles a marcos como SOC 2, ISO 27001, PCI DSS y NIST", "Una consola multi-tenant para muchos clientes, con datos aislados por cliente", "Informes para auditoría en PDF, HTML, JSON o CSV"], entrada="Demo de la plataforma para tu operación"),
 "sonicwall_sandbox": dict(marca="sonicwall", q="¿Qué pasa con los archivos <span class='hl'>pesados o comprimidos</span>?", pos="Capture ATP y Cloud Secure Edge",
   ctx="SonicWall describe cómo Cloud Secure Edge amplía lo que el sandbox del firewall puede analizar.",
   b=["El firewall envía a Capture ATP solo lo que no se conoce como limpio ni malicioso", "Cloud Secure Edge sube el límite del sandbox de 10 MB a 100 MB", "Además descomprime los archivos antes de analizarlos"], entrada="Demo de Cloud Secure Edge", seed=13),
 "aikido_triage": dict(marca="aikido", q="¿Qué hallazgos de seguridad merecen la <span class='hl'>atención</span> de su equipo?", pos="Priorización en código",
   ctx="Aikido ejecuta primero un motor de alcanzabilidad y solo después la revisión con IA.",
   b=["Alcanzabilidad (reachability) primero; triage con IA después", "AutoTriage revisa si un secreto expuesto sigue activo y qué acceso da", "AutoFix abre el pull request en GitHub, GitLab, Bitbucket o Azure DevOps"], entrada="Demo conectando uno o pocos repositorios"),
 "sophos_mdr": dict(marca="sophos", q="¿Quién vigila sus sistemas durante las <span class='hl'>fiestas</span>?", pos="Sophos MDR",
   ctx="Sophos indica que sus analistas eliminan las amenazas por completo, no solo las contienen.",
   b=["Monitoreo, investigación y respuesta 24/7/365", "Los analistas actúan: aíslan equipos, terminan procesos y deshabilitan usuarios", "Respuesta a incidentes incluida, según el plan"], entrada="Revisión de cobertura para fin de año"),
}
for v in D.values(): v.update(n.BR[v["marca"]] | {"marca": v["marca"]})
BG = dict(sophos_costo="grid3d", vicarius_prio="circuit", safetica_byod="topo", action1_anillos="chevrons", segura_audit="binary",
          kriptos_dlp="aurora", seceon_cumplimiento="globe", sonicwall_sandbox="grid3d", aikido_triage="circuit", sophos_mdr="globe")
for k, v in BG.items(): D[k]["bg"] = v
n.D.update(D)

def fest(H, kind):
    c = dict(n.CP, acc="#FFD27A", acc2="#F2B24C", hi="#FFE3A3", onacc="#3a2600", pat="dots"); dy = 0 if H == 1350 else 285
    R = random.Random(8); snow = "".join(f"<circle cx='{R.randint(0,1080)}' cy='{R.randint(0,H)}' r='{R.choice([3,4,5,7,9])}' fill='#fff' fill-opacity='{R.choice([.25,.4,.6])}'/>" for _ in range(70))
    bg = (f"<div class='abs' style='inset:0;background:radial-gradient(900px 700px at 85% 10%,#FFD27A33,transparent 62%),linear-gradient(165deg,#0a1a35,#203C71 130%)'></div>"
          f"<svg class='abs' style='left:0;top:0' width='1080' height='{H}' viewBox='0 0 1080 {H}'>{snow}</svg>")
    if kind == "navidad":
        k, t, sub, foot = "Con cariño, de parte de CPNnet Security", "Feliz <span class='hl'>Navidad</span>", "Gracias por confiar en nosotros y por construir juntos un año de ciberseguridad.", "Que la próxima conversación sea alrededor de la mesa y no de un incidente."
    else:
        k, t, sub, foot = "Cierre de año · Partners", "Gracias por <span class='hl'>2026</span>", "Segura, Aikido, Sophos, Kriptos, Safetica, Vicarius, Action1, Seceon y SonicWall estuvieron con ustedes este año.", "Nos vemos en 2027 con nuevas ideas para sus clientes."
    body = (n.header(c, 64 + dy)
      + f"<div class='abs' style='left:76px;top:{262+dy}px;font-size:24px;font-weight:700;letter-spacing:6px;color:{c['hi']};text-transform:uppercase'>{k}</div>"
      + f"<h1 class='abs' style='left:76px;top:{320+dy}px;width:900px;font-size:118px;line-height:1.02;font-weight:800;letter-spacing:-3px'>{t}</h1>"
      + f"<div class='abs' style='left:76px;top:{640+dy}px;width:600px;font-size:32px;font-weight:600;line-height:1.35'>{sub}</div>"
      + f"<div class='abs' style='left:76px;top:{900+dy}px;width:560px;padding:24px 30px;border-radius:28px;background:linear-gradient(135deg,{c['acc']},{c['acc2']});color:{c['onacc']};font-size:28px;font-weight:800;line-height:1.3'>{foot}</div>"
      + r3.mascot(620, 540 + dy, 640, dark=True)
      + f"<div class='abs' style='left:76px;top:{1262+dy}px;border-radius:999px;background:rgba(255,255,255,.14);border:2px solid {c['acc']}88;padding:12px 32px;font-size:26px;font-weight:700'>#CPNnetPartners</div>")
    return n.doc(H, c, bg, body)

def cierre(H):
    mascot, r3.mascot = r3.mascot, lambda *a, **k: ""  # esta pieza va sin robot
    h = n.page_cierre(H); r3.mascot = mascot
    return h.replace("width:640px", "width:928px").replace("Noviembre: ¿dónde <span style='color:#3A84BD'>empezamos</span> con tu cliente?", "2027: ¿por dónde <span style='color:#3A84BD'>empezamos</span> con tu cliente?").replace("CPNnet | Cierre de noviembre", "CPNnet | Mirando a 2027")

PIECES = [
 ("01", "Mié 2 dic", "sophos-costo-ransomware", "both", lambda H: n.page_post("sophos_costo", H, "A")),
 ("02", "Vie 4 dic", "reel-vicarius-priorizacion", "reel", lambda H: n.page_reel("vicarius_prio")),
 ("03", "Lun 7 dic", "safetica-byod", "both", lambda H: n.page_post("safetica_byod", H, "B")),
 ("04", "Mié 9 dic", "action1-anillos", "both", lambda H: n.page_post("action1_anillos", H, "A")),
 ("05", "Vie 11 dic", "reel-segura-auditoria", "reel", lambda H: n.page_reel("segura_audit")),
 ("06", "Lun 14 dic", "kriptos-dlp", "both", lambda H: n.page_post("kriptos_dlp", H, "B")),
 ("07", "Mié 16 dic", "seceon-cumplimiento", "both", lambda H: n.page_post("seceon_cumplimiento", H, "A")),
 ("08", "Vie 18 dic", "reel-sonicwall-sandbox", "reel", lambda H: n.page_reel("sonicwall_sandbox")),
 ("09", "Lun 21 dic", "aikido-priorizacion", "both", lambda H: n.page_post("aikido_triage", H, "B")),
 ("10", "Mié 23 dic", "sophos-mdr-fiestas", "both", lambda H: n.page_post("sophos_mdr", H, "A")),
 ("11", "Vie 25 dic", "navidad", "both", lambda H: fest(H, "navidad")),
 ("12", "Lun 28 dic", "mirando-2027", "both", cierre),
 ("13", "Mié 30 dic", "gracias-2026", "both", lambda H: fest(H, "gracias")),
]

if __name__ == "__main__":
    only = set(sys.argv[1:])
    with sync_playwright() as pw:
        br = pw.chromium.launch(executable_path="/opt/pw-browsers/chromium", args=["--no-sandbox"])
        if not only:
            for k in ("vicarius", "segura", "sonicwall"):
                c = n.BR[k]; pg = br.new_page(viewport={"width": 1080, "height": 1920})
                pg.set_content(n.doc(1920, c, n.dark_bg(c, 1920, kind={"vicarius":"circuit","segura":"binary","sonicwall":"grid3d"}[k], seed=7), ""), timeout=60000); pg.wait_for_timeout(300)
                pg.screenshot(path=str(n.PUB / f"bgd_{k}.jpg"), type="jpeg", quality=90); pg.close()
        for num, fecha, name, kind, fn in PIECES:
            if only and num not in only: continue
            for H, folder in ([(1920, "1080x1920")] if kind == "reel" else [(1350, "1080x1350"), (1920, "1080x1920")]):
                pg = br.new_page(viewport={"width": 1080, "height": H}); pg.set_content(fn(H), timeout=120000); pg.wait_for_timeout(600)
                pg.screenshot(path=str(OUT / folder / f"{num}_{name}_{folder}.png")); pg.close()
        br.close()
    W, Hh, G = 405, 506, 10; cols = 3; rows = (len(PIECES) + cols - 1) // cols
    sheet = Image.new("RGB", (cols * W + (cols + 1) * G, rows * Hh + (rows + 1) * G), (234, 242, 250))
    for i, (num, fecha, name, kind, fn) in enumerate(PIECES):
        sz = "1080x1920" if kind == "reel" else "1080x1350"; f = OUT / sz / f"{num}_{name}_{sz}.png"
        if not f.exists(): continue
        im = Image.open(f).convert("RGB")
        if im.height > 1350: t = (im.height - 1350) // 2; im = im.crop((0, t, 1080, t + 1350))
        sheet.paste(im.resize((W, Hh)), (G + (i % cols) * (W + G), G + (i // cols) * (Hh + G)))
    sheet.save(OUT / "grilla-diciembre.png", optimize=True); print("ok")
