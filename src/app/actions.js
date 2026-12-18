"use server";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { inspectFolder } from "../server/gcode.mjs";
import { failure } from "../server/errors.mjs";

export async function scan(previous, data) {
  try {
    const input = data.get("folder");
    return { ...(await inspectFolder(input)), input };
  } catch (e) {
    return failure(e);
  }
}

const run = promisify(execFile);

export async function chooseFolder() {
  try {
    let result;
    if (process.platform === "darwin") {
      result = await run("/usr/bin/osascript", ["-e", `try
        activate
        return POSIX path of (choose folder with prompt "Choose the local G-code folder")
      on error number -128
        return ""
      end try`]);
    } else if (process.platform === "win32") {
      result = await run("powershell.exe", ["-NoProfile", "-STA", "-Command", `
        Add-Type -AssemblyName System.Windows.Forms
        $dialog = New-Object System.Windows.Forms.FolderBrowserDialog
        $dialog.Description = 'Choose the local G-code folder'
        if ($dialog.ShowDialog() -eq 'OK') {
          [Console]::OutputEncoding = [Text.UTF8Encoding]::new($false)
          [Console]::WriteLine($dialog.SelectedPath)
        }`]);
    } else {
      result = await run("zenity", ["--file-selection", "--directory", "--title=Choose the local G-code folder"]);
    }
    return { folder: result.stdout.replace(/\r?\n$/, "") };
  } catch (error) {
    if (process.platform === "linux" && error.code === 1 && !error.stderr)
      return { folder: "" };
    return { error: "Could not open the folder window. Enter the folder path to continue." };
  }
}
