import SubPage, { useL } from "../../shared/components/SubPage";
import { isNative } from "../prayer/native";
import { PermissionList } from "./PermissionList";

export function Permissions() {
  const { L } = useL();
  return (
    <SubPage title={L("الأذونات", "Permissions")} back="/more">
      <div className="mx-4 space-y-3 pb-6">
        <p className="text-sm leading-7 text-muted">{L("هنا كل إذن يستخدمه تطبيق نور، ولماذا، وحالته الآن. إن رفضت أي إذن يعمل التطبيق، لكن الميزة المرتبطة به قد لا تعمل.", "Every permission Noor uses, why, and its state now. If you refuse one the app still works, but the feature that needs it may not.")}</p>
        {isNative ? <PermissionList /> : <p className="rounded-2xl border border-line bg-card p-3 text-sm text-muted">{L("الأذونات خاصة بتطبيق الأندرويد. الموقع الإلكتروني يطلب إذن الموقع والإشعارات من المتصفح عند الحاجة.", "Permissions apply to the Android app. The website asks your browser for location when needed.")}</p>}
      </div>
    </SubPage>
  );
}
