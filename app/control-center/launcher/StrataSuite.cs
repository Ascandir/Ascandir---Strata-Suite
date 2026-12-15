// Starter fuer Ascandir - Strata Suite.
// Wird beim Release (GitHub Actions, build/build.sh) gebaut und liegt dann als "Ascandir Strata Suite.exe" im Programmordner.
// Startet den Control-Center-Server unsichtbar (falls er noch nicht laeuft) und oeffnet die Oberflaeche im Browser.
using System;
using System.Diagnostics;
using System.IO;
using System.Net;
using System.Text.RegularExpressions;
using System.Threading;
using System.Windows.Forms;

static class Program
{
    [STAThread]
    static void Main()
    {
        string root = AppDomain.CurrentDomain.BaseDirectory.TrimEnd('\\');
        string ccDir = Path.Combine(root, "control-center");
        int port = 4100;
        try
        {
            string s = File.ReadAllText(Path.Combine(ccDir, "settings.json"));
            Match m = Regex.Match(s, "\"port\"\\s*:\\s*(\\d+)");
            if (m.Success) port = int.Parse(m.Groups[1].Value);
        }
        catch { }
        string url = "http://127.0.0.1:" + port + "/";

        if (!Ping(url))
        {
            string node = Path.Combine(root, @"tools\node\node.exe");
            string server = Path.Combine(ccDir, "server.js");
            if (!File.Exists(node) || !File.Exists(server))
            {
                MessageBox.Show("Node.js oder die Strata Suite wurde nicht gefunden.\n\nErwartet:\n" + node + "\n" + server,
                    "Ascandir - Strata Suite", MessageBoxButtons.OK, MessageBoxIcon.Error);
                return;
            }
            ProcessStartInfo psi = new ProcessStartInfo(node, "\"" + server + "\"");
            psi.WorkingDirectory = ccDir;
            psi.UseShellExecute = false;
            psi.CreateNoWindow = true;
            psi.WindowStyle = ProcessWindowStyle.Hidden;
            Process.Start(psi);

            bool ok = false;
            for (int i = 0; i < 80 && !ok; i++) { Thread.Sleep(250); ok = Ping(url); }
            if (!ok)
            {
                MessageBox.Show("Die Strata Suite startet nicht.\n\nDetails stehen in:\n" + Path.Combine(ccDir, "control-center.log"),
                    "Ascandir - Strata Suite", MessageBoxButtons.OK, MessageBoxIcon.Error);
                return;
            }
        }
        Process.Start(url);
    }

    static bool Ping(string url)
    {
        try
        {
            HttpWebRequest r = (HttpWebRequest)WebRequest.Create(url + "api/ping");
            r.Timeout = 1000;
            r.Proxy = null;
            using (HttpWebResponse resp = (HttpWebResponse)r.GetResponse())
                return resp.StatusCode == HttpStatusCode.OK;
        }
        catch { return false; }
    }
}
