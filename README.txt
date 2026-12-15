SENTRAVIK SYSTEMS INC. — LOCAL WEBSITE SAMPLE

Open locally
1. Extract this entire ZIP into a folder on your computer.
2. Double-click index.html to open the site in your browser.
3. Edit files in VS Code or another text editor. Save, then refresh the browser.
The sample works offline. All site assets are included.

Edit your details
• company.js — enter your address, phone number, business email, and careers email inside the empty quotation marks. Leaving a field blank displays its placeholder. Filled-in email and phone fields become clickable.
• index.html — edit headings, services, sample industries and article text. Search for “Add your company story here.” to find the company introduction placeholder. Review the suggested service descriptions and industry examples before publishing.
• styles.css — change the color variables at the top or adjust the layout.
• assets/sentravik-logo.jpg — the supplied blue shield image, used in the header and hero.

Navigation
The seven main links go to sections on the same page. Each service and each article checklist expands when selected. A compact menu appears on smaller screens. The site does not collect, process, or store inquiries. Email and phone links launch the visitor’s own apps once you enter real contact information.

Optional local server
From the extracted folder, run this in a terminal if Python is installed:
  Windows:       py -m http.server 8000 --bind 127.0.0.1
  macOS/Linux:   python3 -m http.server 8000 --bind 127.0.0.1
Open http://localhost:8000/ in your browser. Press Ctrl+C in the terminal to stop.

When ready for GoDaddy cPanel hosting
Back up any files already in the destination. Upload index.html, styles.css, company.js, site.js, and the assets folder to the domain's document root. Keep index.html directly inside that root. The README is for your local use. Test the domain, mobile menu, contact details, and HTTPS after uploading.
