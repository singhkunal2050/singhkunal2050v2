const { DateTime } = require("luxon")
const pluginPWA = require("eleventy-plugin-pwa")
const syntaxHighlight = require("@11ty/eleventy-plugin-syntaxhighlight");
const criticalCss = require("eleventy-critical-css");
const util = require('util');
const markdownIt = require("markdown-it");


module.exports = function(eleventyConfig) {

  // Configure markdown-it with table support
  const md = markdownIt({
    html: true,
    breaks: true,
    linkify: true,
    typographer: true
  });
  eleventyConfig.setLibrary("md", md);

  // Add a filter using the Config API
  eleventyConfig.addFilter( "postDate", function(dateObj) {
    return DateTime.fromJSDate(dateObj).toLocaleString(DateTime.DATE_MED)    
  });

  // Add a filter for cleaning work url
  eleventyConfig.addFilter( "urlClean", function(url) {
    return url.split("//")[1]
  });

  // Notebook pages: margin dates, posts grouped by year, and a readable link
  const inFormat = f => d => d ? DateTime.fromJSDate(new Date(d)).toFormat(f) : "";
  eleventyConfig.addFilter( "dayMonth", inFormat("d MMM") );
  eleventyConfig.addFilter( "monthYear", inFormat("MMM yyyy") );
  eleventyConfig.addFilter( "host", url => new URL(url).hostname.replace("www.", "") );
  eleventyConfig.addFilter( "byYear", function(items) {
    const years = new Map();
    for (const item of [...items].reverse()) {
      const year = new Date(item.data.date).getFullYear();
      years.set(year, [...(years.get(year) || []), item]);
    }
    return [...years].map(([year, items]) => ({ year, items }));
  });

  // Format date range for experience - takes an experience data object
  eleventyConfig.addFilter( "formatDateRange", function(experienceData) {
    if (!experienceData || !experienceData.date_start) return "";
    const start = DateTime.fromJSDate(experienceData.date_start).toFormat("MMM yyyy");
    if (experienceData.is_current) {
      return `${start} – Present`;
    }
    if (experienceData.date_end) {
      const end = DateTime.fromJSDate(experienceData.date_end).toFormat("MMM yyyy");
      return `${start} – ${end}`;
    }
    return start;
  });

  // Sort by order field
  eleventyConfig.addFilter( "sortByOrder", function(array) {
    if (!array || !Array.isArray(array)) {
      return [];
    }
    return array.sort((a, b) => {
      const orderA = (a && a.data && a.data.order) ? a.data.order : 0;
      const orderB = (b && b.data && b.data.order) ? b.data.order : 0;
      return orderA - orderB;
    });
  });

  //  check if isArticlePage
  eleventyConfig.addFilter( "isArticlePage", function(url) {
    return url.split("/").includes('blog') || url.split("/").includes('snippet');
  });
  
  // debug filter 
  eleventyConfig.addFilter('console', function(value) {
      return util.inspect(value);
  });

  //add plugin
  eleventyConfig.addPlugin(pluginPWA);
  eleventyConfig.addPlugin(syntaxHighlight);
  // eleventyConfig.addPlugin(criticalCss);

  // adding config for tags collection
  // eleventyConfig.addCollection("tagsList", function(collectionApi) {
  //     const tagsList = new Set();
  //     collectionApi.getAll().map( item => {
  //         if (item.data.tags) { // handle pages that don't have tags
  //             item.data.tags.map( tag => tagsList.add(tag))
  //         }
  //     });
  //     return tagsList;
  // });


  // Local preview only: show the 404 page for unknown addresses, as Netlify does,
  // and do not copy clicks and scrolling between open tabs
  eleventyConfig.setBrowserSyncConfig({
    ghostMode: false,
    callbacks: {
      ready: (err, bs) => bs.addMiddleware("*", (req, res) => {
        res.writeHead(404, { "Content-Type": "text/html; charset=UTF-8" });
        res.end(require("fs").readFileSync("public/404.html"));
      })
    }
  });

  eleventyConfig.addWatchTarget("./src/sass/");
  eleventyConfig.addPassthroughCopy("./src/css");
  eleventyConfig.addPassthroughCopy("./src/js");
  eleventyConfig.addPassthroughCopy("./src/img");
  eleventyConfig.addPassthroughCopy('./src/admin');
  eleventyConfig.addPassthroughCopy("./src/fonts");

  // You can return your Config object (optional).
  return {
    dir: {
      input: "src",
      output:"public"
    }
  };
};