# SPDX-FileCopyrightText: 2026 Warden Team
# SPDX-License-Identifier: GPL-3.0-only

{
  inputs,
  callPackage,
  mkShell,
  mold,
  writeShellScriptBin,
  ...
}:
(
  let
    warden = callPackage ./warden.nix { inherit inputs; };
    update-gradle-deps = writeShellScriptBin "update-gradle-deps" ''
      ${warden.mitmCache.updateScript}
    '';
    update-pnpm-deps = writeShellScriptBin "update-pnpm-deps" (builtins.readFile ./update-pnpm-deps.sh);
  in
  mkShell {
    packages = [
      # The Linux linker that .cargo/config.toml selects.
      mold
      update-gradle-deps
      update-pnpm-deps
    ];
  }
)
