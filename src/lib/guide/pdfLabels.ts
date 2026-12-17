// Fixed wording the PDF draws itself (the guide text comes from the guide data).
// Order of the translations: fr, de, es, it, pt, nl. English is the default.
export type PdfLabels = {
  tip: string;
  note: string;
  warning: string;
  internal: string;
  contents: string;
  contentsBlurb: string;
  about: string;
  where: string;
  who: string;
  steps: string;
  see: string;
  mistakes: string;
  page: (i: number, n: number) => string;
  updated: string;
  edition: string;
  unassigned: string;
  cantSignIn: string;
  headAdmin: string;
  headTechnical: string;
  forAdmin: string;
  forTechnical: string;
};

const EN: PdfLabels = {
  tip: "TIP",
  note: "NOTE",
  warning: "WARNING",
  internal: "Internal use only",
  contents: "Contents",
  contentsBlurb: "Every task in this guide, where to find it in the app, and the page it is on.",
  about: "About this guide",
  where: "Where",
  who: "Who",
  steps: "Steps",
  see: "What you should see",
  mistakes: "Common mistakes",
  page: (i, n) => `Page ${i} of ${n}`,
  updated: "Last updated",
  edition: "edition",
  unassigned: "Not assigned yet. Ask an admin.",
  cantSignIn: "Can't sign in at all? Double-check your details and try again; if it still fails, contact an admin.",
  headAdmin: "Head admin",
  headTechnical: "Head technical",
  forAdmin: "Admin and scheduling questions: hours, assigned weeks, campaigns and timesheet corrections.",
  forTechnical: "Technical problems: the app not loading, errors, or something that looks broken.",
};

const T: Record<string, Partial<PdfLabels>> = {
  fr: {
    tip: "ASTUCE", note: "NOTE", warning: "ATTENTION", internal: "Usage interne uniquement", contents: "Sommaire",
    contentsBlurb: "Toutes les tâches de ce guide, où les trouver dans l'application et la page où elles se trouvent.",
    about: "À propos de ce guide", where: "Où", who: "Qui", steps: "Étapes", see: "Ce que vous devez voir", mistakes: "Erreurs courantes",
    page: (i, n) => `Page ${i} sur ${n}`, updated: "Dernière mise à jour", edition: "édition",
    unassigned: "Pas encore attribué. Demandez à un administrateur.",
    cantSignIn: "Impossible de vous connecter ? Vérifiez vos informations et réessayez ; si cela échoue encore, contactez un administrateur.",
    headAdmin: "Administrateur principal", headTechnical: "Responsable technique principal",
    forAdmin: "Questions d'administration et de planification : heures, semaines attribuées, campagnes et corrections de feuilles de temps.",
    forTechnical: "Problèmes techniques : l'application ne se charge pas, erreurs, ou quelque chose qui semble cassé.",
  },
  de: {
    tip: "TIPP", note: "HINWEIS", warning: "WARNUNG", internal: "Nur für den internen Gebrauch", contents: "Inhalt",
    contentsBlurb: "Jede Aufgabe in dieser Anleitung, wo Sie sie in der App finden und auf welcher Seite sie steht.",
    about: "Über diese Anleitung", where: "Wo", who: "Wer", steps: "Schritte", see: "Was Sie sehen sollten", mistakes: "Häufige Fehler",
    page: (i, n) => `Seite ${i} von ${n}`, updated: "Zuletzt aktualisiert", edition: "Ausgabe",
    unassigned: "Noch nicht zugewiesen. Fragen Sie einen Admin.",
    cantSignIn: "Können Sie sich gar nicht anmelden? Prüfen Sie Ihre Angaben und versuchen Sie es erneut; schlägt es weiter fehl, wenden Sie sich an einen Admin.",
    headAdmin: "Haupt-Admin", headTechnical: "Technischer Hauptansprechpartner",
    forAdmin: "Fragen zu Verwaltung und Planung: Stunden, zugewiesene Wochen, Kampagnen und Korrekturen an der Zeiterfassung.",
    forTechnical: "Technische Probleme: die App lädt nicht, Fehler oder etwas, das defekt aussieht.",
  },
  es: {
    tip: "CONSEJO", note: "NOTA", warning: "ADVERTENCIA", internal: "Solo para uso interno", contents: "Índice",
    contentsBlurb: "Todas las tareas de esta guía, dónde encontrarlas en la aplicación y la página en la que están.",
    about: "Acerca de esta guía", where: "Dónde", who: "Quién", steps: "Pasos", see: "Lo que debería ver", mistakes: "Errores habituales",
    page: (i, n) => `Página ${i} de ${n}`, updated: "Última actualización", edition: "edición",
    unassigned: "Aún sin asignar. Pregunte a un administrador.",
    cantSignIn: "¿No puede iniciar sesión? Revise sus datos e inténtelo de nuevo; si sigue fallando, contacte con un administrador.",
    headAdmin: "Administrador principal", headTechnical: "Responsable técnico principal",
    forAdmin: "Preguntas de administración y planificación: horas, semanas asignadas, campañas y correcciones de la hoja de horas.",
    forTechnical: "Problemas técnicos: la aplicación no carga, errores o algo que parece roto.",
  },
  it: {
    tip: "SUGGERIMENTO", note: "NOTA", warning: "ATTENZIONE", internal: "Solo uso interno", contents: "Indice",
    contentsBlurb: "Tutte le attività di questa guida, dove trovarle nell'app e la pagina in cui si trovano.",
    about: "Informazioni su questa guida", where: "Dove", who: "Chi", steps: "Passaggi", see: "Cosa dovresti vedere", mistakes: "Errori comuni",
    page: (i, n) => `Pagina ${i} di ${n}`, updated: "Ultimo aggiornamento", edition: "edizione",
    unassigned: "Non ancora assegnato. Chiedi a un amministratore.",
    cantSignIn: "Non riesci proprio ad accedere? Ricontrolla i dati e riprova; se continua a non funzionare, contatta un amministratore.",
    headAdmin: "Amministratore capo", headTechnical: "Referente tecnico capo",
    forAdmin: "Domande di amministrazione e pianificazione: ore, settimane assegnate, campagne e correzioni del foglio ore.",
    forTechnical: "Problemi tecnici: l'app non si carica, errori o qualcosa che sembra rotto.",
  },
  pt: {
    tip: "DICA", note: "NOTA", warning: "AVISO", internal: "Apenas para uso interno", contents: "Índice",
    contentsBlurb: "Todas as tarefas deste guia, onde as encontrar na aplicação e a página em que estão.",
    about: "Sobre este guia", where: "Onde", who: "Quem", steps: "Passos", see: "O que deve ver", mistakes: "Erros comuns",
    page: (i, n) => `Página ${i} de ${n}`, updated: "Última atualização", edition: "edição",
    unassigned: "Ainda não atribuído. Pergunte a um administrador.",
    cantSignIn: "Não consegue mesmo iniciar sessão? Verifique os seus dados e tente novamente; se continuar a falhar, contacte um administrador.",
    headAdmin: "Administrador principal", headTechnical: "Responsável técnico principal",
    forAdmin: "Questões de administração e planeamento: horas, semanas atribuídas, campanhas e correções da folha de horas.",
    forTechnical: "Problemas técnicos: a aplicação não carrega, erros ou algo que parece avariado.",
  },
  nl: {
    tip: "TIP", note: "OPMERKING", warning: "WAARSCHUWING", internal: "Alleen voor intern gebruik", contents: "Inhoud",
    contentsBlurb: "Elke taak in deze handleiding, waar je ze in de app vindt en op welke pagina ze staat.",
    about: "Over deze handleiding", where: "Waar", who: "Wie", steps: "Stappen", see: "Wat je zou moeten zien", mistakes: "Veelgemaakte fouten",
    page: (i, n) => `Pagina ${i} van ${n}`, updated: "Laatst bijgewerkt", edition: "editie",
    unassigned: "Nog niet toegewezen. Vraag het een beheerder.",
    cantSignIn: "Kun je helemaal niet inloggen? Controleer je gegevens en probeer het opnieuw; lukt het nog steeds niet, neem dan contact op met een beheerder.",
    headAdmin: "Hoofdbeheerder", headTechnical: "Technisch hoofdcontact",
    forAdmin: "Vragen over beheer en planning: uren, toegewezen weken, campagnes en correcties van de urenstaat.",
    forTechnical: "Technische problemen: de app laadt niet, fouten of iets dat kapot lijkt.",
  },
};

export const LOCALES: Record<string, string> = { en: "en-GB", fr: "fr-FR", de: "de-DE", es: "es-ES", it: "it-IT", pt: "pt-PT", nl: "nl-NL" };

export function pdfLabels(lang: string): PdfLabels {
  return { ...EN, ...(T[lang] ?? {}) };
}
