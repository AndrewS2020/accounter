import React from "react";
import {
  Drawer,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Typography,
  Button,
  Divider,
  Badge,
  Box,
} from "@mui/material";
import PeopleIcon from "@mui/icons-material/People";
import ReceiptIcon from "@mui/icons-material/Receipt";
import SettingsIcon from "@mui/icons-material/Settings";
import AutoAwesomeIcon from "@mui/icons-material/AutoAwesome";
import AddIcon from "@mui/icons-material/Add";
import AccountBalanceIcon from "@mui/icons-material/AccountBalance";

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
  const menuItems = [
    {
      id: "documents" as NavTab,
      label: "1. Документи",
      icon: <ReceiptIcon />,
      count: documentsCount,
    },
    {
      id: "counterparties" as NavTab,
      label: "2. Контрагенти",
      icon: <PeopleIcon />,
      count: counterpartiesCount,
    },
    {
      id: "settings" as NavTab,
      label: "3. Налаштування",
      icon: <SettingsIcon />,
    },
  ];

  return (
    <div className="w-full lg:w-64 bg-slate-900 text-white shrink-0 flex flex-col justify-between border-r border-slate-800 shadow-xl">
      <div>
        {/* BRAND TITLE */}
        <div className="p-4 border-b border-slate-800 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center text-white shadow-lg shadow-blue-500/30">
            <AccountBalanceIcon />
          </div>
          <div>
            <Typography variant="h6" className="font-bold text-white leading-tight text-base">
              Accounter
            </Typography>
            <Typography variant="caption" className="text-slate-400 block font-mono text-[11px]">
              Рахунки та Акти ФОП
            </Typography>
          </div>
        </div>

        <div className="p-3"></div>

        {/* MENU ITEMS (1. Контрагенти, 2. Документи, 3. Настройки) */}
        <List className="px-3 space-y-1">
          {menuItems.map((item) => {
            const active = currentTab === item.id;
            return (
              <ListItem key={item.id} disablePadding>
                <ListItemButton
                  selected={active}
                  onClick={() => onSelectTab(item.id)}
                  className={`rounded-xl transition-all ${
                    active
                      ? "bg-blue-600 text-white font-bold shadow-md shadow-blue-600/30"
                      : "text-slate-300 hover:bg-slate-800/80 hover:text-white"
                  }`}
                >
                  <ListItemIcon className={active ? "text-white" : "text-slate-400"}>
                    {item.icon}
                  </ListItemIcon>
                  <ListItemText
                    primary={
                      <span className="font-medium text-sm">
                        {item.label}
                      </span>
                    }
                  />
                  {item.count !== undefined && (
                    <span
                      className={`text-xs px-2 py-0.5 rounded-full font-mono font-bold ${
                        active ? "bg-white/20 text-white" : "bg-slate-800 text-slate-400"
                      }`}
                    >
                      {item.count}
                    </span>
                  )}
                </ListItemButton>
              </ListItem>
            );
          })}
        </List>
      </div>

      {/* QUICK NEW DOC BUTTON IN SIDEBAR */}
      <div className="p-4 border-t border-slate-800 bg-slate-950/50">
        <Button
          fullWidth
          variant="outlined"
          color="inherit"
          startIcon={<AddIcon />}
          onClick={onNewDoc}
          className="border-slate-700 text-slate-200 hover:bg-slate-800 font-semibold py-2 rounded-xl text-xs"
        >
          Новий документ (&lt;30 сек)
        </Button>
      </div>
    </div>
  );
};
