import { NextResponse, type NextRequest } from "next/server";
import ExcelJS from "exceljs";
import { getCurrentUser } from "@/lib/auth";
import { loadDeckDashboard } from "@/lib/dashboard";
import { summarizePrompt, TYPE_LABELS } from "@/lib/questions";
import { APP_TIME_ZONE } from "@/lib/format";
import { POLICY_VERSION } from "@/lib/privacy";

const pct = (r: number | null) => (r === null ? null : Math.round(r * 1000) / 1000);

function fileSafe(s: string) {
  return s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-zA-Z0-9-]+/g, "-").replace(/^-|-$/g, "").slice(0, 60) || "export";
}

/**
 * Excel export of a classroom's progress on a deck. Loi 25: same aggregated indicators as the dashboard,
 * no e-mail addresses, no answer-by-answer history.
 */
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user || user.role !== "TEACHER" || user.privacyPolicyVersion !== POLICY_VERSION) {
    return NextResponse.json({ error: "Accès refusé" }, { status: 403 });
  }
  const { id } = await params;
  const loaded = await loadDeckDashboard(user.id, id, req.nextUrl.searchParams.get("classe") ?? undefined);
  if (!loaded) return NextResponse.json({ error: "Introuvable" }, { status: 404 });
  const { deck, selected, stats } = loaded;
  if (!selected || !stats) return NextResponse.json({ error: "Parcours non attribué" }, { status: 404 });

  const wb = new ExcelJS.Workbook();
  wb.creator = "Ancrage";
  wb.created = new Date();
  const total = deck.questions.length;
  const byId = new Map(deck.questions.map((q) => [q.id, q]));

  const students = wb.addWorksheet("Élèves");
  students.columns = [
    { header: "Élève", key: "name", width: 28 },
    { header: "Complétion", key: "completion", width: 13, style: { numFmt: "0%" } },
    { header: "Questions vues", key: "seen", width: 15 },
    { header: "Questions ancrées", key: "anchored", width: 18 },
    { header: "Sur", key: "total", width: 6 },
    { header: "Réponses", key: "attempts", width: 11 },
    { header: "Réussite", key: "success", width: 11, style: { numFmt: "0%" } },
    { header: "Dernière activité", key: "last", width: 20, style: { numFmt: "yyyy-mm-dd hh:mm" } },
  ];
  for (const s of stats.students) {
    students.addRow({
      name: s.name,
      completion: pct(s.completion),
      seen: s.seen,
      anchored: s.anchored,
      total,
      attempts: s.attempts,
      success: pct(s.successRate),
      // Excel has no time zones: write Québec local time.
      last: s.lastActivity ? new Date(s.lastActivity.toLocaleString("sv-SE", { timeZone: APP_TIME_ZONE }).replace(" ", "T") + "Z") : null,
    });
  }

  const questions = wb.addWorksheet("Questions");
  questions.columns = [
    { header: "N°", key: "n", width: 5 },
    { header: "Type", key: "type", width: 18 },
    { header: "Question", key: "prompt", width: 60 },
    { header: "Réponses", key: "attempts", width: 11 },
    { header: "Réussite", key: "success", width: 11, style: { numFmt: "0%" } },
    { header: "Vue par", key: "seen", width: 10 },
    { header: "Ancrée par", key: "anchored", width: 11 },
    { header: "Élèves", key: "students", width: 8 },
  ];
  for (const q of stats.questions) {
    const question = byId.get(q.id)!;
    questions.addRow({
      n: q.position + 1,
      type: TYPE_LABELS[question.type],
      prompt: summarizePrompt(question.type, question.prompt),
      attempts: q.attempts,
      success: pct(q.successRate),
      seen: q.seenBy,
      anchored: q.anchoredBy,
      students: stats.summary.studentCount,
    });
  }

  const about = wb.addWorksheet("À propos");
  about.columns = [{ width: 28 }, { width: 70 }];
  about.addRows([
    ["Parcours", deck.title],
    ["Classe", selected.name],
    ["Exporté le", new Date().toLocaleString("fr-CA", { timeZone: APP_TIME_ZONE })],
    ["Seuil d'ancrage", `${deck.anchorThreshold} bonnes réponses d'affilée`],
    [],
    ["Confidentialité", "Ce fichier contient des renseignements personnels sur des élèves (Loi 25)."],
    ["", "Conservez-le dans un endroit sécurisé, ne le partagez qu'aux personnes qui en ont besoin,"],
    ["", "et supprimez-le lorsqu'il n'est plus utile. Ne pas l'utiliser seul pour noter un élève."],
  ]);

  for (const ws of [students, questions]) {
    ws.getRow(1).font = { bold: true };
    ws.views = [{ state: "frozen", ySplit: 1 }];
  }
  about.getColumn(1).font = { bold: true };

  const buffer = await wb.xlsx.writeBuffer();
  const name = `suivi-${fileSafe(deck.title)}-${fileSafe(selected.name)}.xlsx`;
  return new NextResponse(buffer as ArrayBuffer, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${name}"`,
      "Cache-Control": "no-store",
    },
  });
}
