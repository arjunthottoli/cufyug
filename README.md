# Question paper archive

A static website that lists question papers and schemes by semester. There is no build step and no server. It is plain HTML, CSS and JavaScript.

Visitors can search by subject, code or exam, filter by programme, semester, exam and type, and open each paper from Google Drive.

## Put it online with GitHub Pages

1. On GitHub, create a new repository, for example `question-papers`. Make it public.
2. Upload everything in this folder to the repository root, so that `index.html` sits at the top level.
   Use **Add file > Upload files** and drag the files and folders in, then commit.
3. Open **Settings > Pages**. Under **Build and deployment**, choose **Deploy from a branch**, pick the `main` branch and the `/ (root)` folder, then save.
4. After a minute the site is live at `https://YOUR-NAME.github.io/question-papers/`.

## Fill it with your real papers

`data/papers.js` starts with a short sample. To list every paper in your Drive folders:

1. Open <https://script.google.com> and create a new project.
2. Paste in `tools/export-papers.gs` and save.
3. Run `exportPapers` and allow access when asked.
4. Open **View > Logs**, follow the link to the new `papers.js` file in your Drive, and download it.
5. Replace `data/papers.js` in the repository with that file and commit.

Repeat these steps whenever you add papers.

## Make the PDFs open for visitors

The site only links to Drive. A visitor can open a paper only if Drive lets them.

- To let anyone with the link view the papers, set `MAKE_PUBLIC = true` in `tools/export-papers.gs` before you run it, or share each semester folder as "Anyone with the link: Viewer".
- To keep the papers private, leave it as is. Only people you have shared the folders with can open them.

Share only papers you are allowed to publish.

## File names

The site reads these details from each file name, so keep the format:

```
[scheme ]subject - CODE1-CODE2 -month year.pdf
```

Examples:

- `integral calculus - MAT2CJ101 -april 2025.pdf`
- `scheme computer networks - BCA3CJ202 -november 2025.pdf`

A file in a different format still appears in the list, but without its code and exam month.

## Folders

```
index.html              the page
css/style.css           the look
js/app.js               search, filters and the list
data/papers.js          the papers shown (replace with your export)
tools/export-papers.gs  Google Apps Script that builds data/papers.js
.nojekyll               tells GitHub Pages to serve the files as they are
```

To change the colours or fonts, edit the variables at the top of `css/style.css`.
