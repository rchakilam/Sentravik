# Sentravik
Company Website

## Publishing to GoDaddy

Push to main or run Publish Sentravik manually from the Actions tab on main.
The FTP login must start in public_html and support explicit FTPS on port 21.
Set FTP_USER and FTP_PASSWORD in repository Actions secrets. FTP_HOST is the
verified cPanel server hostname in .github/workflows/deploy.yml. Update it if GoDaddy migrates the site.

Each run downloads the existing versions of the files it will overwrite and
saves a previous-site ZIP artifact for 30 days before uploading. Anyone with
repository read access can download it. Keep only public files in assets.
Files removed from Git remain on the server. This is not a full cPanel backup.

## Recovering a previous release

Open Actions, select the deployment that replaced the desired version and
download its previous-site artifact. Extract it into the local repository root,
review the differences, commit the restored files and push to main.
For an emergency restore while Actions is unavailable, extract the ZIP into
public_html using cPanel and reconcile the repository before pushing again.
Check the homepage and contact links after restoring. A failed upload can
leave a partial release. Recovery is manual.
