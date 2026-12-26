[![Netlify Status](https://api.netlify.com/api/v1/badges/17603b1a-9c22-4130-817d-37fc149a3257/deploy-status)](https://app.netlify.com/sites/singhkunal2050v2/deploys)

# singhkunal2050.dev

My personal site and blog, designed as a ruled notebook. Text sits on the printed lines, dates live in the red margin, and the blue handwriting is me.

**[Visit the site](https://singhkunal2050.dev)**

<p align="center">
  <img src="docs/then-and-now.png" width="640" alt="A notebook page with two versions of this site taped in: the dark 2021 homepage and the ruled notebook homepage from 2026, beside a cup of cartoon pens">
</p>

## Things to try

- **Borrow a pen.** The four pens on the homepage highlight, cross out, draw and erase. Highlight the right words and a note appears in the margin. There are six to find.
- **Get lost.** Mistype an address and the 404 page suggests the closest page, then lets you draw a line to where you want to go.
- **View source.** The [Taste](https://singhkunal2050.dev/taste/) page lists what I read, play and listen to.

![The homepage, with the yellow highlighter in use and handwritten notes in the margin](docs/home.png)

![The 404 page: a line drawn from an X, past a sleeping cat, to a house marked home](docs/lost.png)

## On a phone

<p>
  <img src="docs/phone-home.png" width="250" alt="Homepage on a phone">
  <img src="docs/phone-projects.png" width="250" alt="Projects page on a phone">
  <img src="docs/phone-about.png" width="250" alt="About page on a phone">
</p>

## Reading

![A blog post on ruled paper, with its date in the margin](docs/post.png)

## How it's built

- [Eleventy](https://www.11ty.dev/) with Nunjucks templates and Markdown content
- Plain CSS and JavaScript, with no front-end framework
- Hosted on Netlify, with a CMS at `/admin`
- The pens use the [CSS Custom Highlight API](https://developer.mozilla.org/en-US/docs/Web/API/CSS_Custom_Highlight_API), so marking text never changes the page's HTML. Marks are saved only in the visitor's browser. Browsers without it show the page without the pens.

## Run it locally

```bash
npm install
npx eleventy --serve
```

Then open http://localhost:8080.

## Where things live

| What | Where |
|---|---|
| Shared page layout | `src/_includes/page.njk` |
| All the styling | `src/css/ruled.css` |
| Homepage text and hidden margin notes | `src/index.njk` |
| Pens | `src/_includes/pens.njk`, `src/js/pens.js` |
| 404 page | `src/404.njk`, `src/js/lost.js` |
| Taste | `src/_data/taste.js` |
| Blog posts and snippets | `src/blog/`, `src/snippet/` |
| Projects, jobs and photos | `src/work/`, `src/experience/`, `src/life-snapshots/` |

Found a bug? [Tell me](https://github.com/singhkunal2050/singhkunal2050v2/issues/new).
