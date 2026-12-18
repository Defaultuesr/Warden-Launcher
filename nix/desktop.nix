# SPDX-FileCopyrightText: 2026 Warden Team
# SPDX-License-Identifier: GPL-3.0-only

{
  inputs,
  makeDesktopItem,
  ...
}:
makeDesktopItem {
  categories = [ "Game" ];
  desktopName = "Warden Launcher";
  exec = "warden-launcher %f";
  icon = "${../apps/app/icons/icon.png}";
  mimeTypes = [
    "application/x-modrinth-modpack+zip"
    "application/x-warden-schematic"
    "x-scheme-handler/warden"
  ];
  name = "Warden Launcher";
  startupWMClass = "Warden Launcher";
  terminal = false;
  type = "Application";
}
