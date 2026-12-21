"use client";

import { useActionState, useState } from "react";

import {
  expandPermissionDependencies,
  permissionDependencies,
  permissionGroups,
  permissionRegistry,
  removePermissionAndDependents,
  type PermissionKey,
} from "../domain/permissions";
import {
  saveUserAccessAction,
  type AccessActionState,
} from "../application/access-actions";

const initialState: AccessActionState = { ok: false, message: "" };

export function AccessEditor({
  user,
  isCurrentUser,
}: {
  user: {
    id: string;
    name: string;
    phone: string;
    status: string;
    roleLabels: string[];
    hasAdminAccess: boolean;
    permissions: PermissionKey[];
    isProtected: boolean;
  };
  isCurrentUser: boolean;
}) {
  const [state, action, pending] = useActionState(
    saveUserAccessAction,
    initialState,
  );
  const [adminEnabled, setAdminEnabled] = useState(user.hasAdminAccess);
  const [selected, setSelected] = useState(
    () => new Set<PermissionKey>(user.permissions),
  );
  const locked = user.isProtected || isCurrentUser;

  function togglePermission(permission: PermissionKey, checked: boolean) {
    setSelected((current) =>
      checked
        ? expandPermissionDependencies([...current, permission])
        : removePermissionAndDependents(current, permission),
    );
  }

  return (
    <section
      className="admin-panel access-editor"
      aria-labelledby="access-user"
    >
      <header>
        <p className="admin-eyebrow">کاربر انتخاب‌شده</p>
        <h2 id="access-user">{user.name}</h2>
        <p>
          <bdi dir="ltr">{user.phone}</bdi> · {user.status}
        </p>
        <p>نقش فعلی: {user.roleLabels.join("، ") || "بدون نقش ثبت‌شده"}</p>
      </header>
      {locked ? (
        <div className="ui-alert ui-alert--information" role="note">
          {user.isProtected
            ? "شما اجازه تغییر دسترسی این حساب محافظت‌شده را ندارید."
            : "برای جلوگیری از قفل‌شدن حساب، دسترسی خودتان را از این بخش تغییر ندهید."}
        </div>
      ) : null}
      <form action={action} aria-busy={pending || undefined}>
        <input type="hidden" name="userId" value={user.id} />
        {state.message ? (
          <p
            className={`catalog-message ${state.ok ? "is-success" : "is-error"}`}
            role={state.ok ? "status" : "alert"}
          >
            {state.message}
          </p>
        ) : null}
        <label className="access-admin-toggle">
          <input
            type="checkbox"
            name="adminEnabled"
            checked={adminEnabled}
            disabled={locked || pending}
            onChange={(event) => {
              const enabled = event.currentTarget.checked;
              setAdminEnabled(enabled);
              if (enabled)
                setSelected((current) => expandPermissionDependencies(current));
            }}
          />
          <span>
            <strong>دسترسی مدیریتی</strong>
            <small>فعال کردن دسترسی ادمین برای همین حساب موجود</small>
          </span>
        </label>
        <div className="access-permission-groups">
          {permissionGroups.map((group) => (
            <fieldset
              key={group.key}
              disabled={!adminEnabled || locked || pending}
            >
              <legend>{group.label}</legend>
              {group.permissions.map((permission) => {
                const dependencies = permissionDependencies[permission] ?? [];
                const dashboard = permission === "dashboard.view";
                return (
                  <label key={permission}>
                    <input
                      type="checkbox"
                      name="permissions"
                      value={permission}
                      checked={dashboard || selected.has(permission)}
                      disabled={dashboard || !adminEnabled || locked || pending}
                      onChange={(event) =>
                        togglePermission(
                          permission,
                          event.currentTarget.checked,
                        )
                      }
                    />
                    <span>
                      {permissionRegistry[permission]}
                      {dependencies.length ? (
                        <small>
                          دسترسی پایه لازم:{" "}
                          {dependencies
                            .map((item) => permissionRegistry[item])
                            .join("، ")}
                        </small>
                      ) : null}
                    </span>
                  </label>
                );
              })}
            </fieldset>
          ))}
        </div>
        <button
          className="ui-button ui-button--primary"
          disabled={locked || pending}
        >
          {pending ? "در حال ذخیره..." : "ذخیره دسترسی‌ها"}
        </button>
      </form>
    </section>
  );
}
