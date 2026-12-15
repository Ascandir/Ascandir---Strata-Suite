// Ascandir - Strata Suite - Setup, Update und Deinstallation (eine Datei, .NET Framework 4.x, WinForms)
// Aufruf:  Setup.exe                 -> normale Installation mit Ordnerwahl
//          Setup.exe /update <ordner> -> stilles Update aus der Oberflaeche heraus
//          Deinstallieren.exe         -> Deinstallation
// Installation: Ordner waehlen -> Programmdateien entpacken -> Node.js (portabel) laden -> Verknuepfung + Eintrag unter "Apps".
// Den Rest (Git, GitHub-CLI, OpenCode, Strata, Agenten) richtet die Strata Suite beim ersten Start selbst ein.
using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.IO.Compression;
using System.Net;
using System.Reflection;
using System.Text.RegularExpressions;
using System.Threading;
using System.Windows.Forms;
using Microsoft.Win32;

static class App
{
    public const string Name = "Ascandir - Strata Suite";
    public const string ExeName = "Ascandir Strata Suite.exe";
    public const string Version = "0.0.0-dev";          // wird beim Build aus der Datei VERSION ersetzt
    public const string RegKey = @"Software\Microsoft\Windows\CurrentVersion\Uninstall\AscandirStrataSuite";
    public const string OldRegKey = @"Software\Microsoft\Windows\CurrentVersion\Uninstall\StrataControlCenter";   // Version 1.0.x
    public const string OldName = "Strata Control Center";
    public static readonly Color Bg = Color.FromArgb(19, 21, 27), Card = Color.FromArgb(30, 33, 43), Text = Color.FromArgb(230, 232, 239),
        Muted = Color.FromArgb(139, 144, 160), Accent = Color.FromArgb(111, 92, 255), Line = Color.FromArgb(42, 46, 58);

    [STAThread]
    static void Main(string[] args)
    {
        ServicePointManager.SecurityProtocol = (SecurityProtocolType)3072; // TLS 1.2
        Application.EnableVisualStyles();
        Application.SetCompatibleTextRenderingDefault(false);
        string exe = Assembly.GetExecutingAssembly().Location;
        if (args.Length >= 2 && args[0] == "/uninstall-run") { Application.Run(new UninstallForm(args[1])); return; }
        if (args.Length >= 2 && args[0] == "/update") { Application.Run(new InstallForm(args[1])); return; }
        if ((args.Length >= 1 && args[0] == "/uninstall") || Path.GetFileName(exe).ToLowerInvariant().StartsWith("deinstall"))
        {
            // aus dem Temp-Ordner weiterlaufen, damit der Programmordner komplett geloescht werden kann
            string root = Path.GetDirectoryName(exe);
            string tmp = Path.Combine(Path.GetTempPath(), "scc-deinstallieren-" + Guid.NewGuid().ToString("N").Substring(0, 6) + ".exe");
            File.Copy(exe, tmp, true);
            Process.Start(new ProcessStartInfo(tmp, "/uninstall-run \"" + root + "\"") { UseShellExecute = false });
            return;
        }
        Application.Run(new InstallForm());
    }

    // ---------------------------------------------------------------- Helfer
    public static Label L(string t, float size, bool bold, Color c) { var l = new Label { Text = t, AutoSize = true, ForeColor = c, BackColor = Color.Transparent }; l.Font = new Font("Segoe UI", size, bold ? FontStyle.Bold : FontStyle.Regular); return l; }
    public static Button B(string t, bool primary)
    {
        var b = new Button { Text = t, FlatStyle = FlatStyle.Flat, ForeColor = primary ? Color.White : Text, BackColor = primary ? Accent : Card, AutoSize = false, Height = 34, Width = 150, Cursor = Cursors.Hand };
        b.FlatAppearance.BorderColor = primary ? Accent : Line; b.Font = new Font("Segoe UI", 10f, primary ? FontStyle.Bold : FontStyle.Regular); return b;
    }
    public static CheckBox C(string t, bool on) { var c = new CheckBox { Text = t, Checked = on, AutoSize = true, ForeColor = Text, BackColor = Color.Transparent }; c.Font = new Font("Segoe UI", 10f); return c; }
    public static TextBox LogBox() { return new TextBox { Multiline = true, ReadOnly = true, ScrollBars = ScrollBars.Vertical, BackColor = Color.FromArgb(13, 14, 18), ForeColor = Color.FromArgb(174, 179, 194), BorderStyle = BorderStyle.FixedSingle, Font = new Font("Consolas", 9f) }; }
    public static Icon AppIcon() { try { return Icon.ExtractAssociatedIcon(Assembly.GetExecutingAssembly().Location); } catch { return null; } }

    public static bool Ping(int port)
    {
        try { var r = (HttpWebRequest)WebRequest.Create("http://127.0.0.1:" + port + "/api/ping"); r.Timeout = 1000; r.Proxy = null; using (var x = (HttpWebResponse)r.GetResponse()) return x.StatusCode == HttpStatusCode.OK; }
        catch { return false; }
    }
    public static void Post(int port, string path)
    {
        try { var r = (HttpWebRequest)WebRequest.Create("http://127.0.0.1:" + port + path); r.Method = "POST"; r.Timeout = 3000; r.Proxy = null; r.ContentType = "application/json"; r.ContentLength = 2; using (var s = r.GetRequestStream()) s.Write(new byte[] { 123, 125 }, 0, 2); using (r.GetResponse()) { } }
        catch { }
    }
    public static int RunWait(string file, string args, Dictionary<string, string> env, int timeoutMs)
    {
        try
        {
            var psi = new ProcessStartInfo(file, args) { UseShellExecute = false, CreateNoWindow = true, WindowStyle = ProcessWindowStyle.Hidden };
            if (env != null) foreach (var kv in env) psi.EnvironmentVariables[kv.Key] = kv.Value;
            using (var p = Process.Start(psi)) { if (!p.WaitForExit(timeoutMs)) { try { p.Kill(); } catch { } return -1; } return p.ExitCode; }
        }
        catch { return -1; }
    }
    public static Dictionary<string, string> AppEnv(string root)
    {
        return new Dictionary<string, string> {
            { "APPDATA", Path.Combine(root, @"appdata\roaming") }, { "LOCALAPPDATA", Path.Combine(root, @"appdata\local") },
            { "STRATA_DATA_DIR", Path.Combine(root, "strata") }, { "STRATA_COMPONENTS_DIR", Path.Combine(root, @"strata\components") }, { "STRATA_NO_PATH", "1" } };
    }
    public static void KillUnder(string root, Action<string> log)
    {
        string r = root.TrimEnd('\\') + "\\";
        foreach (var p in Process.GetProcesses())
        {
            try
            {
                if (p.Id == Process.GetCurrentProcess().Id) continue;
                string f = p.MainModule.FileName;
                if (f != null && f.StartsWith(r, StringComparison.OrdinalIgnoreCase)) { log("Beende " + Path.GetFileName(f) + " (" + p.Id + ")"); p.Kill(); p.WaitForExit(5000); }
            }
            catch { }
        }
    }
    public static void Shortcut(string lnkPath, string target, string workDir, string icon, string desc)
    {
        Type t = Type.GetTypeFromProgID("WScript.Shell");
        object sh = Activator.CreateInstance(t);
        object lnk = t.InvokeMember("CreateShortcut", BindingFlags.InvokeMethod, null, sh, new object[] { lnkPath });
        Type lt = lnk.GetType();
        lt.InvokeMember("TargetPath", BindingFlags.SetProperty, null, lnk, new object[] { target });
        lt.InvokeMember("WorkingDirectory", BindingFlags.SetProperty, null, lnk, new object[] { workDir });
        lt.InvokeMember("IconLocation", BindingFlags.SetProperty, null, lnk, new object[] { icon });
        lt.InvokeMember("Description", BindingFlags.SetProperty, null, lnk, new object[] { desc });
        lt.InvokeMember("Save", BindingFlags.InvokeMethod, null, lnk, null);
    }
    public static string DesktopLink() { return Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.DesktopDirectory), Name + ".lnk"); }
    public static string OldDesktopLink() { return Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.DesktopDirectory), OldName + ".lnk"); }
    public static void RemoveFromUserPath(Func<string, bool> drop, Action<string> log)
    {
        using (var k = Registry.CurrentUser.OpenSubKey("Environment", true))
        {
            if (k == null) return;
            object raw = k.GetValue("Path", null, RegistryValueOptions.DoNotExpandEnvironmentNames);
            if (raw == null) return;
            RegistryValueKind kind = k.GetValueKind("Path");
            var keep = new List<string>(); bool changed = false;
            foreach (string e in raw.ToString().Split(';'))
            {
                if (e.Trim().Length > 0 && drop(Environment.ExpandEnvironmentVariables(e.Trim().Trim('"')))) { changed = true; log("PATH-Eintrag entfernt: " + e); continue; }
                keep.Add(e);
            }
            if (changed) k.SetValue("Path", string.Join(";", keep.ToArray()), kind);
        }
    }
    public static void DeleteDir(string d, Action<string> log)
    {
        if (!Directory.Exists(d)) return;
        for (int i = 0; i < 3; i++)
        {
            try { foreach (var f in Directory.GetFiles(d, "*", SearchOption.AllDirectories)) File.SetAttributes(f, FileAttributes.Normal); Directory.Delete(d, true); log("Geloescht: " + d); return; }
            catch (Exception e) { if (i == 2) log("Konnte nicht loeschen: " + d + " (" + e.Message + ")"); Thread.Sleep(1500); }
        }
    }
}

// ==================================================================== Installation
class InstallForm : Form
{
    TextBox dir, log; CheckBox desk, cleanup, startNow; Button go, cancel, browse; ProgressBar bar; Panel page1, page2; Label status;
    string root; bool updateMode;

    // Update-Modus: kein Fragen, Ordner kommt aus der Oberflaeche, danach automatisch neu starten
    public InstallForm(string updateRoot) : this()
    {
        updateMode = true; root = updateRoot.TrimEnd('\\');
        Text = App.Name + " – Update auf " + App.Version;
        page1.Visible = false; page2.Visible = true; status.Text = "Aktualisiere auf Version " + App.Version + " …";
        Shown += (s, e) =>
        {
            bool d = File.Exists(App.DesktopLink()) || File.Exists(App.OldDesktopLink());
            var th = new Thread(() => Work(d, false)) { IsBackground = true }; th.SetApartmentState(ApartmentState.STA); th.Start();
        };
    }

    public InstallForm()
    {
        Text = App.Name + " " + App.Version + " – Setup"; ClientSize = new Size(640, 470); FormBorderStyle = FormBorderStyle.FixedDialog; MaximizeBox = false;
        StartPosition = FormStartPosition.CenterScreen; BackColor = App.Bg; ForeColor = App.Text; Icon = App.AppIcon(); Font = new Font("Segoe UI", 10f);

        var title = App.L(App.Name, 18f, true, App.Text); title.Location = new Point(24, 18); Controls.Add(title);
        var sub = App.L("Ascandir · lokale KI-Werkstatt · Version " + App.Version, 9.5f, false, App.Muted); sub.Location = new Point(26, 56); Controls.Add(sub);

        page1 = new Panel { Location = new Point(0, 88), Size = new Size(640, 382), BackColor = App.Bg }; Controls.Add(page1);
        var t1 = App.L("Installationsordner – hier landet ALLES (Programme, KI-Modelle, Projekte, Einstellungen):", 9.5f, false, App.Text);
        t1.Location = new Point(24, 6); page1.Controls.Add(t1);
        dir = new TextBox { Location = new Point(26, 32), Width = 470, BackColor = App.Card, ForeColor = App.Text, BorderStyle = BorderStyle.FixedSingle, Text = DefaultDir() };
        page1.Controls.Add(dir);
        browse = App.B("Durchsuchen …", false); browse.Location = new Point(504, 30); browse.Width = 112; browse.Height = 28; page1.Controls.Add(browse);
        browse.Click += (s, e) => { using (var f = new FolderBrowserDialog { SelectedPath = dir.Text, Description = "Installationsordner wählen", ShowNewFolderButton = true }) if (f.ShowDialog() == DialogResult.OK) dir.Text = f.SelectedPath; };
        var hint = App.L("Tipp: ein Pfad ohne Leerzeichen, auf einem Laufwerk mit mindestens 100 GB frei.\nNichts wird in AppData abgelegt.", 9f, false, App.Muted);
        hint.Location = new Point(26, 64); page1.Controls.Add(hint);
        desk = App.C("Verknüpfung auf dem Desktop anlegen", true); desk.Location = new Point(26, 112); page1.Controls.Add(desk);
        cleanup = App.C("Alte Strata-Einrichtung aufräumen (empfohlen)", true); cleanup.Location = new Point(26, 142); page1.Controls.Add(cleanup);
        var ch = App.L("Entfernt Reste der bisherigen Einrichtung: %LOCALAPPDATA%\\Strata und %APPDATA%\\Strata\n(alte Engine-Kopie, Einstellungen), den alten PATH-Eintrag, die Variable STRATA_DATA_DIR\nund alte Starter-Dateien im Ordner. KI-Modelle, Projekte und Agenten bleiben erhalten.", 8.8f, false, App.Muted);
        ch.Location = new Point(44, 168); page1.Controls.Add(ch);
        var after = App.L("Nach der Installation öffnet sich die Oberfläche im Browser und richtet den Rest ein:\nGit, GitHub, OpenCode, Strata fürs Heimnetz und die Grundausstattung an Agenten.", 9.5f, false, App.Text);
        after.Location = new Point(24, 240); page1.Controls.Add(after);
        go = App.B("Installieren", true); go.Location = new Point(466, 322); page1.Controls.Add(go);
        cancel = App.B("Abbrechen", false); cancel.Location = new Point(306, 322); page1.Controls.Add(cancel);
        cancel.Click += (s, e) => Close();
        go.Click += (s, e) => Start();
        AcceptButton = go;

        page2 = new Panel { Location = new Point(0, 88), Size = new Size(640, 382), BackColor = App.Bg, Visible = false }; Controls.Add(page2);
        status = App.L("Installiere …", 11f, true, App.Text); status.Location = new Point(24, 4); page2.Controls.Add(status);
        bar = new ProgressBar { Location = new Point(26, 34), Size = new Size(590, 8), Style = ProgressBarStyle.Marquee }; page2.Controls.Add(bar);
        log = App.LogBox(); log.Location = new Point(26, 52); log.Size = new Size(590, 250); page2.Controls.Add(log);
        startNow = App.C("Strata Suite jetzt starten", true); startNow.Location = new Point(26, 326); startNow.Visible = false; page2.Controls.Add(startNow);
    }

    static string DefaultDir()
    {
        foreach (var key in new[] { App.RegKey, App.OldRegKey })
            try { using (var k = Registry.CurrentUser.OpenSubKey(key)) { var v = k == null ? null : k.GetValue("InstallLocation") as string; if (!string.IsNullOrEmpty(v)) return v; } } catch { }
        if (Directory.Exists(@"C:\Gaming\AI\Strata")) return @"C:\Gaming\AI\Strata";
        return @"C:\Gaming\AI\Strata";
    }

    void Log(string s) { if (InvokeRequired) { BeginInvoke(new Action<string>(Log), s); return; } log.AppendText(s + Environment.NewLine); }
    void Status(string s) { if (InvokeRequired) { BeginInvoke(new Action<string>(Status), s); return; } status.Text = s; }

    void Start()
    {
        root = dir.Text.Trim().TrimEnd('\\');
        if (root.Length < 4 || !Path.IsPathRooted(root)) { MessageBox.Show(this, "Bitte einen vollständigen Ordnerpfad angeben, z. B. C:\\Gaming\\AI\\Strata", App.Name); return; }
        string w = Environment.GetFolderPath(Environment.SpecialFolder.Windows), pf = Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles);
        if (root.StartsWith(w, StringComparison.OrdinalIgnoreCase) || root.StartsWith(pf, StringComparison.OrdinalIgnoreCase) || root.Length <= 3)
        { MessageBox.Show(this, "Bitte einen eigenen Ordner wählen (nicht Windows, nicht „Programme“, nicht direkt ein Laufwerk).", App.Name); return; }
        page1.Visible = false; page2.Visible = true;
        bool d = desk.Checked, c = cleanup.Checked;
        var th = new Thread(() => Work(d, c)) { IsBackground = true }; th.SetApartmentState(ApartmentState.STA); th.Start();
    }

    void Work(bool desktop, bool clean)
    {
        try
        {
            Directory.CreateDirectory(root);
            if (updateMode) { Status("Warte, bis die Oberfläche beendet ist …"); for (int i = 0; i < 40 && App.Ping(4100); i++) Thread.Sleep(500); }
            if (App.Ping(4100)) { Status("Beende die laufende Strata Suite …"); App.Post(4100, "/api/shutdown"); for (int i = 0; i < 60 && App.Ping(4100); i++) Thread.Sleep(1000); }
            Thread.Sleep(800);
            if (clean) Cleanup();

            Status("Programmdateien entpacken …");
            Extract();

            string node = Path.Combine(root, @"tools\node\node.exe");
            if (!File.Exists(node)) { Status("Node.js laden …"); InstallNode(); } else Log("Node.js ist schon da.");

            Status("Abschließen …");
            string self = Assembly.GetExecutingAssembly().Location;
            string uninst = Path.Combine(root, "Deinstallieren.exe");
            if (!string.Equals(Path.GetFullPath(self), Path.GetFullPath(uninst), StringComparison.OrdinalIgnoreCase)) File.Copy(self, uninst, true);
            string exe = Path.Combine(root, App.ExeName);
            // Version 1.0.x ("Strata Control Center") ablösen
            try { string old = Path.Combine(root, App.OldName + ".exe"); if (File.Exists(old)) { File.Delete(old); Log("Alter Starter entfernt."); } } catch { }
            try { if (File.Exists(App.OldDesktopLink())) { File.Delete(App.OldDesktopLink()); desktop = true; } } catch { }
            try { Registry.CurrentUser.DeleteSubKeyTree(App.OldRegKey, false); } catch { }
            string icon = Path.Combine(root, @"control-center\launcher\icon.ico");
            using (var k = Registry.CurrentUser.CreateSubKey(App.RegKey))
            {
                k.SetValue("DisplayName", App.Name); k.SetValue("DisplayVersion", App.Version); k.SetValue("Publisher", "Ascandir");
                k.SetValue("InstallLocation", root); k.SetValue("DisplayIcon", icon); k.SetValue("UninstallString", "\"" + uninst + "\"");
                k.SetValue("NoModify", 1, RegistryValueKind.DWord); k.SetValue("NoRepair", 1, RegistryValueKind.DWord);
            }
            Log("Eintrag unter „Apps“ angelegt.");
            if (desktop) { try { App.Shortcut(App.DesktopLink(), exe, root, icon, "Ascandir - Strata Suite – lokale KI-Werkstatt"); Log("Desktop-Verknüpfung angelegt."); } catch (Exception e) { Log("Verknüpfung nicht möglich: " + e.Message); } }
            Finish(true, null);
        }
        catch (Exception e) { Log("FEHLER: " + e.Message); Finish(false, e.Message); }
    }

    void Cleanup()
    {
        Status("Alte Einrichtung aufräumen …");
        string oldStrata = Path.Combine(root, @"strata\terminal\current\bin\strata.cmd");
        if (File.Exists(oldStrata)) { Log("Stoppe eine evtl. laufende alte Strata-Instanz …"); App.RunWait(Environment.GetEnvironmentVariable("ComSpec") ?? "cmd.exe", "/d /c \"\"" + oldStrata + "\" launch --stop\"", null, 90000); }
        App.KillUnder(root, Log);
        App.DeleteDir(Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Strata"), Log);
        App.DeleteDir(Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData), "Strata"), Log);
        try { if (Environment.GetEnvironmentVariable("STRATA_DATA_DIR", EnvironmentVariableTarget.User) != null) { Environment.SetEnvironmentVariable("STRATA_DATA_DIR", null, EnvironmentVariableTarget.User); Log("Variable STRATA_DATA_DIR entfernt."); } } catch { }
        try { App.RemoveFromUserPath(p => p.TrimEnd('\\').EndsWith(@"\Strata\terminal\current\bin", StringComparison.OrdinalIgnoreCase) || p.TrimEnd('\\').EndsWith(@"strata\terminal\current\bin", StringComparison.OrdinalIgnoreCase), Log); } catch (Exception e) { Log("PATH: " + e.Message); }
        foreach (var f in new[] { "umgebung.cmd", "Coding-Agent starten.cmd", "Strata stoppen.cmd", "GitHub-Login.cmd", "Terminal mit Umgebung.cmd", "Modell wechseln.cmd", "modell-wechseln.ps1", "Control Center starten.cmd" })
        { string p = Path.Combine(root, f); if (File.Exists(p)) { try { File.Delete(p); Log("Alte Datei entfernt: " + f); } catch { } } }
        string oldLnk = Path.Combine(root, "temp"); // alte Temp-Reste
        App.DeleteDir(oldLnk, s => { });
    }

    void Extract()
    {
        Stream res = Assembly.GetExecutingAssembly().GetManifestResourceStream("payload.zip");
        if (res == null) throw new Exception("Programmpaket fehlt in der Setup-Datei.");
        using (var zip = new ZipArchive(res, ZipArchiveMode.Read))
        {
            int n = 0;
            foreach (var e in zip.Entries)
            {
                if (string.IsNullOrEmpty(e.Name)) continue; // Ordner
                string target = Path.Combine(root, e.FullName.Replace('/', '\\'));
                if (target.EndsWith(@"control-center\settings.json", StringComparison.OrdinalIgnoreCase) && File.Exists(target)) continue;
                Directory.CreateDirectory(Path.GetDirectoryName(target));
                using (var i = e.Open()) using (var o = File.Create(target)) i.CopyTo(o);
                n++;
            }
            Log(n + " Programmdateien entpackt.");
            // Einstellungen einer aelteren Control-Center-Version (vor dem Setup) verwerfen, damit die Ersteinrichtung sauber laeuft
            string st = Path.Combine(root, @"control-center\settings.json");
            try { if (File.Exists(st) && !File.ReadAllText(st).Contains("setupDone")) { File.Delete(st); Log("Alte Control-Center-Einstellungen zurückgesetzt."); } } catch { }
        }
    }

    void InstallNode()
    {
        string tmp = Path.Combine(root, "temp"); Directory.CreateDirectory(tmp);
        string idx;
        using (var wc = new WebClient()) { wc.Headers.Add("User-Agent", "strata-control-center-setup"); idx = wc.DownloadString("https://nodejs.org/dist/index.json"); }
        Match m = Regex.Match(idx, "\\{\"version\":\"(v[0-9.]+)\"[^}]*?\"lts\":\"[^\"]+\"");
        if (!m.Success) throw new Exception("Konnte die aktuelle Node.js-Version nicht ermitteln.");
        string v = m.Groups[1].Value;
        string url = "https://nodejs.org/dist/" + v + "/node-" + v + "-win-x64.zip";
        string zipFile = Path.Combine(tmp, "node.zip");
        Log("Lade Node.js " + v + " …");
        using (var wc = new WebClient())
        {
            wc.Headers.Add("User-Agent", "strata-control-center-setup");
            int last = -10;
            var done = new ManualResetEvent(false); Exception err = null;
            wc.DownloadProgressChanged += (s, e) => { if (e.ProgressPercentage >= last + 10) { last = e.ProgressPercentage; Log("  " + e.ProgressPercentage + " %"); } };
            wc.DownloadFileCompleted += (s, e) => { err = e.Error; done.Set(); };
            wc.DownloadFileAsync(new Uri(url), zipFile);
            done.WaitOne();
            if (err != null) throw new Exception("Node.js-Download fehlgeschlagen: " + err.Message);
        }
        string dest = Path.Combine(root, @"tools\node");
        using (var zip = ZipFile.OpenRead(zipFile))
            foreach (var e in zip.Entries)
            {
                int cut = e.FullName.IndexOf('/'); if (cut < 0 || string.IsNullOrEmpty(e.Name)) continue;
                string target = Path.Combine(dest, e.FullName.Substring(cut + 1).Replace('/', '\\'));
                Directory.CreateDirectory(Path.GetDirectoryName(target));
                using (var i = e.Open()) using (var o = File.Create(target)) i.CopyTo(o);
            }
        File.Delete(zipFile);
        Log("Node.js " + v + " installiert.");
    }

    void Finish(bool ok, string err)
    {
        if (InvokeRequired) { BeginInvoke(new Action<bool, string>(Finish), ok, err); return; }
        bar.Style = ProgressBarStyle.Continuous; bar.Value = ok ? 100 : 0;
        status.Text = ok ? "Fertig! ✓" : "Installation fehlgeschlagen";
        status.ForeColor = ok ? Color.FromArgb(61, 220, 132) : Color.FromArgb(255, 93, 108);
        var close = App.B(ok ? "Schließen" : "Beenden", true); close.Location = new Point(466, 320); page2.Controls.Add(close);
        if (ok && updateMode)
        {
            Log("Starte die Strata Suite neu …");
            try { Process.Start(new ProcessStartInfo(Path.Combine(root, App.ExeName)) { WorkingDirectory = root }); } catch (Exception x) { Log(x.Message); }
            var t = new System.Windows.Forms.Timer { Interval = 2500 }; t.Tick += (s, e) => { t.Stop(); Close(); }; t.Start();
            close.Text = "Schließen";
        }
        else if (ok) { Log(""); Log("Beim ersten Start richtet die Oberfläche den Rest ein (Git, GitHub, OpenCode, Strata)."); startNow.Visible = true; }
        close.Click += (s, e) =>
        {
            if (ok && !updateMode && startNow.Checked) { try { Process.Start(new ProcessStartInfo(Path.Combine(root, App.ExeName)) { WorkingDirectory = root }); } catch (Exception x) { MessageBox.Show(x.Message); } }
            Close();
        };
        AcceptButton = close;
    }
}

// ==================================================================== Deinstallation
class UninstallForm : Form
{
    readonly string root; CheckBox keepProjects, keepModels; TextBox log; Button go, cancel; Label status;

    public UninstallForm(string root)
    {
        this.root = root.TrimEnd('\\');
        Text = App.Name + " – Deinstallieren"; ClientSize = new Size(600, 430); FormBorderStyle = FormBorderStyle.FixedDialog; MaximizeBox = false;
        StartPosition = FormStartPosition.CenterScreen; BackColor = App.Bg; ForeColor = App.Text; Icon = App.AppIcon(); Font = new Font("Segoe UI", 10f);
        var t = App.L(App.Name + " deinstallieren", 16f, true, App.Text); t.Location = new Point(22, 18); Controls.Add(t);
        var s = App.L("Ordner: " + this.root + "\nAlles wird beendet (Strata, Agenten, Oberfläche) und der Ordner gelöscht.", 9.5f, false, App.Muted); s.Location = new Point(24, 54); Controls.Add(s);
        keepProjects = App.C("Meine Projekte behalten (Ordner „Projekte“)", true); keepProjects.Location = new Point(24, 104); Controls.Add(keepProjects);
        keepModels = App.C("KI-Modelle behalten (Ordner „modelle“, viele GB – spart erneuten Download)", true); keepModels.Location = new Point(24, 132); Controls.Add(keepModels);
        status = App.L("", 10.5f, true, App.Text); status.Location = new Point(22, 166); Controls.Add(status);
        log = App.LogBox(); log.Location = new Point(24, 192); log.Size = new Size(552, 170); Controls.Add(log);
        go = App.B("Deinstallieren", true); go.BackColor = Color.FromArgb(150, 40, 55); go.FlatAppearance.BorderColor = go.BackColor; go.Location = new Point(426, 378); Controls.Add(go);
        cancel = App.B("Abbrechen", false); cancel.Location = new Point(266, 378); Controls.Add(cancel);
        cancel.Click += (a, b) => { SelfDelete(); Close(); };
        go.Click += (a, b) => { go.Enabled = false; cancel.Enabled = false; keepModels.Enabled = keepProjects.Enabled = false; bool kp = keepProjects.Checked, km = keepModels.Checked; new Thread(() => Work(kp, km)) { IsBackground = true }.Start(); };
    }
    void Log(string s) { if (InvokeRequired) { BeginInvoke(new Action<string>(Log), s); return; } log.AppendText(s + Environment.NewLine); }

    void Work(bool keepProj, bool keepMod)
    {
        try
        {
            Log("Beende Strata Suite, Agenten und Strata …");
            if (App.Ping(4100)) { App.Post(4100, "/api/shutdown"); for (int i = 0; i < 90 && App.Ping(4100); i++) Thread.Sleep(1000); }
            string strata = Path.Combine(root, @"strata\terminal\current\bin\strata.cmd");
            if (File.Exists(strata)) App.RunWait(Environment.GetEnvironmentVariable("ComSpec") ?? "cmd.exe", "/d /c \"\"" + strata + "\" launch --stop\"", App.AppEnv(root), 90000);
            App.KillUnder(root, Log);
            Thread.Sleep(1000);
            if (Directory.Exists(root))
            {
                foreach (var d in Directory.GetDirectories(root))
                {
                    string n = Path.GetFileName(d).ToLowerInvariant();
                    if ((keepProj && n == "projekte") || (keepMod && n == "modelle")) { Log("Behalte: " + d); continue; }
                    App.DeleteDir(d, Log);
                }
                foreach (var f in Directory.GetFiles(root)) { try { File.SetAttributes(f, FileAttributes.Normal); File.Delete(f); } catch (Exception e) { Log("Konnte nicht löschen: " + f + " (" + e.Message + ")"); } }
                try { if (Directory.GetFileSystemEntries(root).Length == 0) Directory.Delete(root); } catch { }
            }
            foreach (var l in new[] { App.DesktopLink(), App.OldDesktopLink() }) try { if (File.Exists(l)) File.Delete(l); } catch { }
            foreach (var k in new[] { App.RegKey, App.OldRegKey }) try { Registry.CurrentUser.DeleteSubKeyTree(k, false); } catch { }
            Log("Fertig.");
            BeginInvoke(new Action(() => { status.Text = "Deinstalliert ✓"; status.ForeColor = Color.FromArgb(61, 220, 132); cancel.Text = "Schließen"; cancel.Enabled = true; }));
        }
        catch (Exception e) { Log("FEHLER: " + e.Message); BeginInvoke(new Action(() => { cancel.Text = "Schließen"; cancel.Enabled = true; })); }
    }
    protected override void OnFormClosed(FormClosedEventArgs e) { base.OnFormClosed(e); SelfDelete(); }
    static bool deleting;
    static void SelfDelete()
    {
        if (deleting) return; deleting = true;
        try
        {
            string me = Assembly.GetExecutingAssembly().Location;
            Process.Start(new ProcessStartInfo(Environment.GetEnvironmentVariable("ComSpec") ?? "cmd.exe", "/d /c timeout /t 3 /nobreak >nul & del /f /q \"" + me + "\"") { CreateNoWindow = true, UseShellExecute = false, WindowStyle = ProcessWindowStyle.Hidden });
        }
        catch { }
    }
}
