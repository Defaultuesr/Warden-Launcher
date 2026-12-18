# SPDX-FileCopyrightText: 2026 Warden Team
# SPDX-License-Identifier: GPL-3.0-only

{
  inputs,
  buildFHSEnv,
  callPackage,
  lib,

  launchEnv,
  ...
}:
let
  warden = callPackage ./warden.nix { inherit inputs; };
in
buildFHSEnv {
  name = "warden-launcher";
  targetPkgs =
    pkgs:
    builtins.concatLists [
      [ warden ]
      (with pkgs; [
        # For Warden
        libnotify
        gtk3
        webkitgtk_4_1
        libayatana-appindicator
        gdk-pixbuf
        cairo
        glib
        dbus
        libsoup_3
        glib-networking
        cacert
        # For Minecraft
        stdenv.cc.cc.lib
        ## native versions
        glfw3-minecraft
        openal
        ## openal
        alsa-lib
        libjack2
        libpulseaudio
        pipewire
        ## glfw
        libGL
        libx11
        libxcursor
        libxext
        libxrandr
        libxxf86vm
        wayland
        udev # oshi
        vulkan-loader # VulkanMod's lwjglt
        flite
        gamemode
        libusb1
      ])
    ];
  profile = ''
    set -o allexport
    ${lib.toShellVars launchEnv}
    set +o allexport
  '';
  runScript = ''
    "${warden}/bin/Warden Launcher"
  '';
}
