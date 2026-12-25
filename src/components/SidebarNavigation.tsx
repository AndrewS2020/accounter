import React from "react";
import {
  FileText,
  Users,
  Settings,
  Plus,
  Landmark,
} from "lucide-react";

export type NavTab = "counterparties" | "documents" | "settings";

interface SidebarNavigationProps {
  currentTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  onNewDoc: () => void;
  counterpartiesCount: number;
  documentsCount: number;
}

export const SidebarNavigation: React.FC<SidebarNavigationProps> = ({
  currentTab,
  onSelectTab,
  onNewDoc,
  counterpartiesCount,
  documentsCount,
}) => {
  const menuItems: Array<{
    id: NavTab;
    label: string;
    icon: React.ReactNode;
    count?: number;
  }> = [
    {
      id: "documents",
      label: "Документи",
      icon: <FileText className="w-[18px] h-[18px] shrink-0" strokeWidth={1.9} />,
      count: documentsCount,
    },
    {
      id: "counterparties",
      label: "Контрагенти",
      icon: <Users className="w-[18px] h-[18px] shrink-0" strokeWidth={1.9} />,
      count: counterpartiesCount,
    },
    {
      id: "settings",
      label: "Налаштування",
      icon: <Settings className="w-[18px] h-[18px] shrink-0" strokeWidth={1.9} />,
    },
  ];

  return (
    <aside className="w-full lg:w-[232px] bg-slate-50/80 text-slate-900 shrink-0 flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-slate-200 lg:h-screen">
      <div>
        {/* BRAND */}
        <div className="px-5 py-5 flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 flex items-center justify-center text-white shadow-sm shadow-blue-600/25 shrink-0">
            <Landmark className="w-[18px] h-[18px]" strokeWidth={2} />
          </div>
          <div className="min-w-0">
            <div className="font-bold text-[15px] tracking-tight text-slate-900 leading-tight">
              Accounter
            </div>
            <div className="text-[11px] text-slate-500 leading-tight mt-0.5 truncate">
              Рахунки та Акти ФОП
            </div>
          </div>
        </div>

        {/* PRIMARY CTA */}
        <div className="px-4 pb-4">
          <button
            type="button"
            onClick={onNewDoc}
            className="w-full flex items-center justify-center gap-2 rounded-xl bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white text-[13px] font-semibold py-2.5 px-3.5 shadow-sm shadow-blue-600/20 transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4 shrink-0" strokeWidth={2.4} />
            <span>Новий документ</span>
          </button>
        </div>

        <div className="mx-4 border-t border-slate-100 mb-4" />

        {/* NAV */}
        <div className="px-3">
          <div className="px-3 mb-2 text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-400">
            Розділи
          </div>
          <nav className="space-y-1">
            {menuItems.map((item) => {
              const active = currentTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  className={`relative w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl text-[13.5px] transition-all cursor-pointer ${
                    active
                      ? "bg-blue-50 text-blue-700 font-semibold"
                      : "text-slate-600 font-medium hover:bg-slate-50 hover:text-slate-900"
                  }`}
                >
                  {active && (
                    <span className="absolute left-0 top-2 bottom-2 w-[3px] rounded-r-full bg-blue-600" />
                  )}
                  <span className="flex items-center gap-3 min-w-0">
                    <span
                      className={`transition-colors ${
                        active ? "text-blue-600" : "text-slate-400"
                      }`}
                    >
                      {item.icon}
                    </span>
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.count !== undefined && (
                    <span
                      className={`text-[11px] px-2 py-0.5 rounded-md font-semibold tabular-nums ${
                        active
                          ? "bg-blue-100/90 text-blue-700"
                          : "bg-slate-100 text-slate-500"
                      }`}
                    >
                      {item.count}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>
      </div>

      {/* FOOTER STATUS */}
      <div className="px-5 py-4 border-t border-slate-100">
        <div className="flex items-center gap-2 text-[11px] text-slate-500">
          <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
          <span className="font-medium text-slate-600">Локальна БД</span>
          <span className="text-slate-400">·</span>
          <span className="text-[10.5px] text-slate-400 truncate">
            JSON + IDB
          </span>
        </div>
      </div>
    </aside>
  );
};
