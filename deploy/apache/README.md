# Hosting on an Apache 2.x server

The whole site (calculator, user guide, developer guide and WebAssembly demo)
is a folder of static files. Every URL in it is relative, so it can be served
from any folder at any depth, for example `https://example.org/tools/GS1checkdigits/`.
Nothing has to be configured for the path, and nothing runs on the server.

## 1. Get the files

Either download the ready-made package: on GitHub, open **Actions > Pages**,
choose the latest run on `main`, and download the artifact **apache-site**. It
is a zip that contains `gs1-check-digits-apache.tar.gz`.

Or build it yourself, with Node.js 20 or later:

```sh
npm run app:install      # once
npm run app:build
npm run apache:build     # writes _site/, including _site/.htaccess
npm run apache:package   # optional: gs1-check-digits-apache.tar.gz
```

## 2. Upload

The examples use `user@example.org` and the folder
`/var/www/html/tools/GS1checkdigits`. Replace both with your own.

With rsync, from the repository folder. The trailing slashes matter. `--delete`
removes files on the server that are no longer part of the site, which keeps
old hashed files from piling up; leave it out if the folder holds anything else.

```sh
rsync -avz --delete _site/ user@example.org:/var/www/html/tools/GS1checkdigits/
```

Or with the package:

```sh
scp gs1-check-digits-apache.tar.gz user@example.org:/tmp/
ssh user@example.org 'mkdir -p /var/www/html/tools/GS1checkdigits && tar -xzf /tmp/gs1-check-digits-apache.tar.gz -C /var/www/html/tools/GS1checkdigits && rm /tmp/gs1-check-digits-apache.tar.gz'
```

With an SFTP or FTP client, upload the contents of `_site/`. Make sure the
client shows hidden files, because `.htaccess` has to be uploaded too.

## 3. Let Apache read the .htaccess file

The `.htaccess` file only uses directives of the `FileInfo` class. If the
server already allows `.htaccess` files, as most shared hosts do, there is
nothing to do. Otherwise add this to the virtual host and reload Apache:

```apache
<Directory /var/www/html/tools/GS1checkdigits>
    AllowOverride FileInfo
    Require all granted
</Directory>
```

These modules do the work. Each block in the file is skipped when its module is
missing, so the site still works without them, only with fewer headers.

| Module | Used for | Enable on Debian or Ubuntu |
| --- | --- | --- |
| `mod_mime` | `application/wasm` for `.wasm`, UTF-8 for text files | on by default |
| `mod_headers` | caching and security headers | `sudo a2enmod headers` |
| `mod_deflate` | compression | `sudo a2enmod deflate` |
| `mod_setenvif` | one-year caching of files with a hash in their name | on by default |

After `a2enmod`, run `sudo systemctl reload apache2`.

If you manage the server configuration and prefer not to use `.htaccess`, paste
the contents of `deploy/apache/htaccess` inside the `<Directory>` block above
and set `AllowOverride None`. It works unchanged there.

## 4. Check

Replace the address with your own.

```sh
SITE=https://example.org/tools/GS1checkdigits

# The WebAssembly module: expect "content-type: application/wasm",
# "content-encoding: gzip" and "cache-control: no-cache".
curl -sI -H 'Accept-Encoding: gzip' $SITE/wasm/gs1-check.wasm

# The page: expect "cache-control: no-cache", a content-security-policy line
# and "x-content-type-options: nosniff".
curl -sI $SITE/

# Without the trailing slash: expect a 301 redirect to the address with it.
curl -sI $SITE
```

Then open the address in a browser and:

1. Choose **GTIN-13**, enter `629104150021`, and choose **Both** as the engine.
   The check digit is 3 and the page says that JavaScript and WebAssembly give
   the same result.
2. Open the user guide and the developer guide from the header.
3. Open the browser's developer tools and look at the console. It should show
   no errors.

## What the .htaccess file does

| Setting | Effect |
| --- | --- |
| Media types | `.wasm` is served as `application/wasm`, so the browser compiles it while it downloads. Text files are declared as UTF-8. |
| Compression | HTML, CSS, JavaScript, JSON and WebAssembly are compressed with gzip. The user guide, the largest file at about 1 MB, shrinks by a third. |
| Caching | Files in `assets/` with a content hash in their name are kept for a year. Everything else is revalidated on each visit, so an upload is visible at once. |
| ETags off | Works around an Apache quirk in which compressed files are never answered with "304 Not Modified". Revalidation uses the file date instead. |
| Security headers | `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`, `Cross-Origin-Opener-Policy`, `Permissions-Policy`, and a Content Security Policy that allows the site's own folder, `ref.gs1.org` for the GS1 stylesheet and logo, and the font service that stylesheet uses. |

Two things are left to the server configuration because they apply to the whole
host, not to one folder: redirecting HTTP to HTTPS, and the
`Strict-Transport-Security` header.

The Content Security Policy allows inline scripts and `unsafe-eval`. Both are
needed by the two guides, which are single files with inline scripts and compile
their templates in the browser. The site has no forms that send data, no cookies
and no user content, so there is little for a stricter policy to protect.

## Updating

Upload again in the same way. Pages are revalidated on every visit, so visitors
get the new version on their next page load. The guides can be read offline;
their offline copy refreshes itself the next time the reader is online.
