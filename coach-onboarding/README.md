# Coach onboarding

A shared team app for onboarding newly hired coaches. It is built from the
"Onboarding Checklist for Athletic Dept Hires" Google Sheet.

- **Live app:** https://claude.ai/artifact/MojitxF58kgadcRqdojPF9 (a Claude artifact
  with a shared database: every teammate sees the same coaches and checkboxes)
- **Desktop app:** open the link in the Claude desktop app and choose
  "Install desktop app". The installed app shows desktop notifications, a menu-bar/tray
  count and a Dock badge for tasks that are due or overdue.

## How it works

1. **New hire**: enter the coach's name, title/sport, role (head or assistant) and start
   date. The app creates every checklist task and sets due dates relative to the start
   date. The checklist reads in date order, starting with the hiring steps:
   - Application completed on the Diocesan website: 28 days before the start date
   - Final interview with the Principal: 21 days before
   - Contract sent: 17 days before
   - Contract signed: 14 days before
   - Meet with HR for onboarding: 10 days before

   Athletics onboarding tasks stay on hold, with no reminders, until every hiring step is
   done. After that they follow these due dates:
   - Final Forms: 5 days before the start date
   - Keys: 3 days before
   - Trainings and medical documents: on the start date
   - General info: 3 days after
   - Schedules: 7 days after
   - Staff introductions: 14 days after

   Campus keys default to Jim. Everything else defaults to the owner you enter.
2. **Reminders**: overdue tasks, tasks due today, the next 7 days and later, plus
   trainings that expire soon. Pick your name under "I am" to see only your tasks.
   "Copy reminder email" copies a digest grouped by owner.
3. **Renewals**: when you check off a recurring training, its expiry date is filled in.
   CPR/First Aid gets 2 years, and the AIA course, Concussion, Safe Environment and the
   Handbook get 1 year. The training comes back as a reminder 60 days before it expires.
4. **Calendar**: the calendar icon on any task adds it to Google Calendar.

`index.html` is the whole app. To change the default checklist, edit the `TPL` array
at the top of its script, then republish the artifact.
