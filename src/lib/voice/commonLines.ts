/**
 * commonLines.ts – Lines the app says often and that are the same for every household. Only these are
 * kept as sound on the device (see ownVoice.ts), so nothing here may contain a name or a value.
 */

import { wakeCopy } from "../tourCopy";
import { formCopy } from "../forms/copy";
import { FORMS, pick } from "../forms/schemas";
import { getTranslations } from "../i18n";
import type { AppLang } from "../lang";

export function commonLines(lang: AppLang): string[] {
  const t = getTranslations(lang);
  const g = t.guide;
  const c = formCopy(lang);
  return [
    g.greeting,
    wakeCopy(lang).yes,
    g.beginSpeaking,
    g.startAsk,
    g.saveAsk,
    g.saving,
    t.off.sync.savedHere,
    g.yesNoAgain,
    g.notUnderstood,
    g.nothingHeard,
    g.whichHousehold,
    g.cancelled,
    g.paused,
    g.goingBack,
    g.reviewFirst,
    g.newName,
    g.notSaved,
    g.saveNothing,
    g.changeAsk,
    g.help,
    ...[g.pages.dashboard, g.pages.due, g.pages.followups, g.pages.households, g.pages.registers].map(g.opening),
    c.notUnderstood,
    c.askDone,
    ...FORMS.flatMap((f) => [g.opening(pick(f.label, lang)), ...f.fields.map((x) => `${pick(x.label, lang)}?`)]),
  ];
}
