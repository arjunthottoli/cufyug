/**
 * Exports every PDF in your semester folders into a papers.js file for the website.
 *
 * How to run it (once, and again whenever you add papers):
 *   1. Open https://script.google.com and choose New project.
 *   2. Paste this whole file and save.
 *   3. Choose the function exportPapers and press Run. Allow access when asked.
 *   4. Open View > Logs. It prints a link to a new file called papers.js in your Drive.
 *   5. Download that file and put it in the website's data folder, replacing the old one.
 *
 * It runs as you, so it can read your folders. It does not change or move any paper.
 */

// Semester folders. The IDs are the ones used when the papers were sorted.
var FOLDERS = {
  FYUG: {
    1: "1crvqQBVfGEcUn_V2RqzxIiMMQbUHzY81",
    2: "1PazMeAhXs60jEdh9Q8ymxbNOeVkclrke",
    3: "1NtitDl2YV3n6f6uxSVv8lKUbS3-gq0Jp",
    4: "1Yq-7tmjZ6ym4mNUH-LO3ki90wv2Coypg",
    5: "1xUWBRi_tnrk78znjR5TBZDQwBB2gXIlG",
    6: "1Iatn95XVYzweFzhfu2PflD58JMWphmKc",
    7: "15VUme20FELQ-WPI1HgheQfbQlSfPerQ0",
    8: "1PIfoy9pIATi-aqetUkfNY8WSJ5em1G2B"
  },
  PG: {
    1: "1VLMDLORQSKwHP7OxS3K2KraNCToxJYVi",
    2: "1Bk3RyCGWvaT7tVYzy6gyP3tYp0ucrLui",
    3: "1u9ELvPQNI39479uHOd6MN6kbUC2EEf9l",
    4: "1VRyy-a2GWjmB8eFGs-QqbLrREQNKWTM3"
  }
};

// Set to true to make every exported PDF viewable by anyone with its link.
// Leave it false if you only want people you have already shared the folders with.
var MAKE_PUBLIC = false;

function exportPapers() {
  var rows = [];

  Object.keys(FOLDERS).forEach(function (program) {
    Object.keys(FOLDERS[program]).forEach(function (semester) {
      var folder = DriveApp.getFolderById(FOLDERS[program][semester]);
      var files = folder.getFiles();
      while (files.hasNext()) {
        var file = files.next();
        if (file.getMimeType() !== MimeType.PDF) continue;
        if (MAKE_PUBLIC) {
          file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
        }
        rows.push({
          name: file.getName(),
          program: program,
          semester: Number(semester),
          url: "https://drive.google.com/file/d/" + file.getId() + "/view"
        });
      }
    });
  });

  rows.sort(function (a, b) {
    return a.program.localeCompare(b.program) ||
           a.semester - b.semester ||
           a.name.localeCompare(b.name);
  });

  var text = "/* Generated " + new Date().toISOString() + " by tools/export-papers.gs */\n" +
             "window.PAPERS = " + JSON.stringify(rows, null, 1) + ";\n";

  var out = DriveApp.createFile("papers.js", text, MimeType.PLAIN_TEXT);
  Logger.log(rows.length + " papers exported. Download the file here: " + out.getUrl());
}
