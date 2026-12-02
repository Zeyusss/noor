import { useState } from "react";
import SubPage, { useL } from "../../shared/components/SubPage";
import { Row, Section } from "../more/settingsUi";
import { wipeAllData } from "./deleteData";

/** Two steps: read what will be deleted, then confirm on a separate screen. */
export default function DeleteData() {
  const { L } = useL();
  const [step, setStep] = useState<"info" | "confirm" | "busy" | "failed">("info");
  const go = async () => {
    setStep("busy");
    try { await wipeAllData(); window.location.replace(import.meta.env.BASE_URL); } catch { setStep("failed"); }
  };
  const list = [
    L("إعداداتك: المدينة، القارئ، الترجمة، المظهر واللغة", "Your settings: city, reciter, translation, appearance and language"),
    L("المفضلة وما حفظته وآخر موضع قراءة والختمة والسبحة والقضاء وسجل الصلوات", "Favorites, memorized ayahs, last read place, khatma, tasbih, missed prayers and prayer log"),
    L("كل ما حمّلته للاستخدام بدون نت: النصوص والصوت", "Everything downloaded for offline use: text and audio"),
    L("كل تنبيهات الأذان والتذكيرات المجدولة على الهاتف وإعداداتها", "All adhan alerts and reminders scheduled on the phone, and their settings"),
  ];
  const red = "min-h-11 rounded-full bg-[#9b2c2c] px-5 text-sm font-semibold text-white";
  const outline = "min-h-11 rounded-full border border-brown px-5 text-sm font-semibold text-brown";
  return (
    <SubPage title={L("حذف كل بياناتي", "Delete all my data")} sub={L("من هذا الجهاز فقط", "From this device only")} back="/more/settings">
      <div className="mx-4">
        {step === "info" && (
          <Section title={L("ما الذي سيُحذف؟", "What will be deleted?")} hint={L("لا يوجد حساب ولا بيانات عندنا. كل شيء على جهازك.", "There is no account and we hold no data. Everything is on your device.")}>
            <Row>
              <ul className="list-disc space-y-1.5 ps-5 text-sm leading-7 text-ink">{list.map((x) => <li key={x}>{x}</li>)}</ul>
              <p className="mt-3 text-xs text-muted">{L("لا يمكن التراجع بعد الحذف. بعده يعود التطبيق كأنه جديد.", "This cannot be undone. Afterwards the app is as new.")}</p>
              <button type="button" onClick={() => setStep("confirm")} className={`${red} mt-3`}>{L("متابعة", "Continue")}</button>
            </Row>
          </Section>
        )}
        {step === "confirm" && (
          <section role="alertdialog" aria-labelledby="del-h" className="card p-5 text-center">
            <h2 id="del-h" className="kufi text-lg text-brown">{L("هل أنت متأكد؟", "Are you sure?")}</h2>
            <p className="mt-2 text-sm leading-7 text-ink">{L("سيُحذف كل شيء من هذا الجهاز ولا يمكن استرجاعه.", "Everything will be deleted from this device and cannot be recovered.")}</p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              <button type="button" onClick={go} className={red}>{L("نعم، احذف كل شيء", "Yes, delete everything")}</button>
              <button type="button" onClick={() => setStep("info")} className={outline}>{L("إلغاء", "Cancel")}</button>
            </div>
          </section>
        )}
        {step === "busy" && <p role="status" className="card p-5 text-center text-sm text-ink">{L("جارٍ الحذف...", "Deleting...")}</p>}
        {step === "failed" && (
          <section className="card p-5 text-center">
            <p role="alert" className="text-sm text-ink">{L("تعذّر إكمال الحذف. حاول مرة أخرى.", "Deleting did not finish. Try again.")}</p>
            <button type="button" onClick={() => setStep("confirm")} className={`${outline} mt-3`}>{L("حاول مرة أخرى", "Try again")}</button>
          </section>
        )}
      </div>
    </SubPage>
  );
}
