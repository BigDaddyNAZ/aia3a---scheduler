import datetime as dt
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.worksheet.datavalidation import DataValidation
from openpyxl.formatting.rule import FormulaRule

F = 'Arial'
HDR = PatternFill('solid', fgColor='1B2A4A'); HFONT = Font(name=F, bold=True, color='FFFFFF')
INPUT = PatternFill('solid', fgColor='FFF2CC')
base = Font(name=F, size=10)
DATE = 'mmm d, yyyy'
D = dt.date

TPL = [
 ('Training','Athletic Department - Coaches Handbook','Should be signed through Final Forms','Both',0,12,''),
 ('Training','First Aid, CPR & AED','Every 2 years. Upload to Final Forms','Both',0,24,''),
 ('Training','AIA Sport Specific Course','Every year. Upload to Final Forms','Head coach',0,12,''),
 ('Training','NFHS Fundamentals of Coaching','One time. Upload to Final Forms','Head coach',0,0,''),
 ('Training','NFHS Concussion in Sports','Every year. Upload to Final Forms','Head coach',0,12,''),
 ('Training','Safe Environment','Every year. Send SET instructions if needed','Both',0,12,''),
 ('Other requirements','Access & update Final Forms','All training documents uploaded under the coach profile; rosters are on Final Forms','Head coach',-5,0,''),
 ('Other requirements','Confirm access to Athletics Facilities Calendar','How coaches see available gym and field times','Head coach',3,0,''),
 ('Other requirements','Provide practice schedules','Requested schedules get added to the department calendar','Head coach',7,0,''),
 ('Other requirements','Review current game schedules on AZPreps365','Adjustments to games need to be addressed as soon as possible','Head coach',7,0,''),
 ('Campus access','TMK key','','Head coach',-3,0,'Jim'),
 ('Campus access','5 key','','Head coach',-3,0,'Jim'),
 ('Campus access','Football field gate key','','Head coach',-3,0,'Jim'),
 ('Campus access','Black gate code or key','','Head coach',-3,0,'Jim'),
 ('Campus access','Press box key','','Head coach',-3,0,'Jim'),
 ('Medical info','Medical documentation','Uploaded to Final Forms','Head coach',0,0,''),
 ('Medical info','Injury documentation, rehab & insurance','Review document collection, injury reporting and clearance procedures','Head coach',7,0,''),
 ('General info','"What The P"','','Head coach',3,0,''),
 ('General info','School bell schedule','','Head coach',3,0,''),
 ('General info','AIA access','','Head coach',3,0,''),
 ('General info','Emergency Action Plan (EAP)','Review the SCP EAP and make any updates as needed','Head coach',3,0,''),
] + [('Key staff introductions', n, '', 'Head coach', 14, 0, '') for n in
     ['Principal','Vice Principal','Dean of Students','Counselors','HR','Finance','IT','Athletic Trainer']]

def header(ws, cols, widths):
    ws.append(cols)
    for i, c in enumerate(ws[1]):
        c.fill = HDR; c.font = HFONT; c.alignment = Alignment(vertical='center', wrap_text=True)
    for i, w in enumerate(widths):
        ws.column_dimensions[chr(65+i)].width = w
    ws.freeze_panes = 'A2'; ws.row_dimensions[1].height = 30

def fontall(ws):
    for row in ws.iter_rows():
        for c in row:
            if c.row > 1 or ws.title in ('How to use','Settings'):
                if c.font is None or not c.font.bold: c.font = Font(name=F, size=c.font.size if c.font and c.font.size else 10, bold=c.font.bold if c.font else False, color=c.font.color if c.font else None)

wb = Workbook()
# ---------- How to use ----------
h = wb.active; h.title = 'How to use'
lines = [
 ('Coach onboarding (test copy)', 16, True),
 ('A checklist for every new coach, with daily reminder emails to whoever owns each task.', 11, False),
 ('', 10, False),
 ('One-time setup', 12, True),
 ('1. Open Extensions > Apps Script, delete what is there, paste the reminder script, and click Save.', 10, False),
 ('2. Reload this sheet. A "Coach onboarding" menu appears next to Help.', 10, False),
 ('3. The first time you use the menu, Google asks you to authorize the script. Click Continue, choose your account, then Allow.', 10, False),
 ('4. On the Team tab, add each person who owns tasks and their email.', 10, False),
 ('5. On the Settings tab, put your own email in "Test mode" (B7) so every email comes to you while testing.', 10, False),
 ('', 10, False),
 ('Adding a new coach', 12, True),
 ('1. On the Coaches tab, fill in a row: name, title/sport, role, start date and default owner. Leave "Checklist created" blank.', 10, False),
 ('2. Choose Coach onboarding > Create checklists for new coaches. Their tasks are added to the Tasks tab with due dates set from the start date.', 10, False),
 ('3. As work gets done, set Status to Done on the Tasks tab. The completed date fills in, and recurring trainings get an expiry date.', 10, False),
 ('', 10, False),
 ('Reminders', 12, True),
 ('Coach onboarding > Preview reminder emails shows exactly what each person would get, without sending anything.', 10, False),
 ('Coach onboarding > Send reminder emails now sends them immediately.', 10, False),
 ('Coach onboarding > Turn on daily reminder emails sends them automatically every morning, even when nobody has the sheet open.', 10, False),
 ('Each owner gets one email listing their overdue tasks, tasks due within the lead time on Settings, and trainings about to expire.', 10, False),
 ('Tasks whose owner has no email on the Team tab go to the summary address on Settings (or to you, if that is blank).', 10, False),
 ('Every email sent or previewed is listed on the Email log tab.', 10, False),
 ('', 10, False),
 ('Changing the checklist', 12, True),
 ('Edit the Checklist template tab. New checklists use it; existing ones are not changed.', 10, False),
 ('', 10, False),
 ('The rows marked "Sample" on the Coaches and Tasks tabs are test data. Delete them before using this for real.', 10, False),
]
for t, s, b in lines:
    h.append([t]); h.cell(h.max_row, 1).font = Font(name=F, size=s, bold=b)
h.column_dimensions['A'].width = 120

# ---------- Coaches ----------
co = wb.create_sheet('Coaches')
header(co, ['Coach name','Title / sport','Role','Start date','Default owner','Checklist created','Tasks done','Tasks total','% done','Overdue tasks'],
       [26,30,16,14,20,16,11,11,9,12])
coaches = [('Sample - Alex Rivera','Head Coach, Girls Volleyball','Head coach',D(2026,12,14),'Athletic Director',D(2026,12,1)),
           ('Sample - Jordan Lee','Assistant Coach, Girls Volleyball','Assistant coach',D(2027,1,5),'Athletic Director',None)]
for i,(n,t,r,s,o,c) in enumerate(coaches, start=2):
    co.append([n,t,r,s,o,c,
      f'=COUNTIFS(Tasks!$A:$A,$A{i},Tasks!$G:$G,"Done")', f'=COUNTIF(Tasks!$A:$A,$A{i})',
      f'=IF(H{i}=0,"",G{i}/H{i})', f'=COUNTIFS(Tasks!$A:$A,$A{i},Tasks!$L:$L,"Overdue")'])
# formulas for more blank rows so new coaches get progress automatically
for i in range(4, 51):
    co.append([None]*6 + [f'=IF($A{i}="","",COUNTIFS(Tasks!$A:$A,$A{i},Tasks!$G:$G,"Done"))', f'=IF($A{i}="","",COUNTIF(Tasks!$A:$A,$A{i}))',
               f'=IF(OR($A{i}="",H{i}=0),"",G{i}/H{i})', f'=IF($A{i}="","",COUNTIFS(Tasks!$A:$A,$A{i},Tasks!$L:$L,"Overdue"))'])
for r in range(2, 51):
    co.cell(r,4).number_format = DATE; co.cell(r,6).number_format = DATE; co.cell(r,9).number_format = '0%'
    for c in range(1,6): co.cell(r,c).fill = INPUT
dv = DataValidation(type='list', formula1='"Head coach,Assistant coach"', allow_blank=True); co.add_data_validation(dv); dv.add('C2:C50')

# ---------- Tasks ----------
ta = wb.create_sheet('Tasks')
header(ta, ['Coach','Section','Task','Notes','Owner','Due date','Status','Completed on','Renews every (months)','Expires','Days until due','Reminder'],
       [24,20,40,44,18,13,13,14,12,13,11,13])
start = D(2026,12,14)
done = {'Athletic Department - Coaches Handbook': D(2026,12,10), 'First Aid, CPR & AED': D(2025,1,10), 'TMK key': D(2026,12,11),
        'Access & update Final Forms': D(2026,12,9), 'NFHS Fundamentals of Coaching': D(2026,12,12)}
inprog = {'Medical documentation'}
r = 2
for s, t, n, ap, d, rn, o in TPL:
    st = 'Done' if t in done else ('In progress' if t in inprog else 'Not started')
    ta.append(['Sample - Alex Rivera', s, t, n, o or 'Athletic Director', start + dt.timedelta(days=d), st, done.get(t), rn,
       f'=IF(AND(I{r}>0,ISNUMBER(H{r})),EDATE(H{r},I{r}),"")',
       f'=IF(OR(G{r}="Done",G{r}="N/A",F{r}=""),"",F{r}-TODAY())',
       f'=IF(G{r}="N/A","",IF(G{r}="Done",IF(J{r}="","",IF(J{r}<TODAY(),"Expired",IF(J{r}-TODAY()<=Settings!$B$4,"Renew soon",""))),IF(F{r}="","",IF(F{r}<TODAY(),"Overdue",IF(F{r}=TODAY(),"Due today",IF(F{r}-TODAY()<=Settings!$B$3,"Due soon",""))))))'])
    r += 1
for rr in range(2, 1001):
    for c in (6,8,10): ta.cell(rr,c).number_format = DATE
    ta.cell(rr,11).number_format = '0'
dv2 = DataValidation(type='list', formula1='"Not started,In progress,Done,N/A"', allow_blank=True); ta.add_data_validation(dv2); dv2.add('G2:G1000')
ta.conditional_formatting.add('A2:L1000', FormulaRule(formula=['OR($L2="Overdue",$L2="Expired")'], fill=PatternFill('solid', bgColor='FCE4D6'), font=Font(color='C23C00', bold=True)))
ta.conditional_formatting.add('A2:L1000', FormulaRule(formula=['OR($L2="Due today",$L2="Due soon",$L2="Renew soon")'], fill=PatternFill('solid', bgColor='FFF2CC')))
ta.conditional_formatting.add('A2:L1000', FormulaRule(formula=['$G2="Done"'], font=Font(color='808080')))
ta.auto_filter.ref = 'A1:L1000'
for rr in range(2, r):
    for c in (3,4): ta.cell(rr,c).alignment = Alignment(wrap_text=True, vertical='top')

# ---------- Checklist template ----------
tp = wb.create_sheet('Checklist template')
header(tp, ['Section','Task','Notes','Applies to','Days from start date','Renews every (months)','Owner (blank = coach\'s default owner)'], [22,40,50,14,12,12,22])
for row in TPL: tp.append(list(row))
for rr in range(2, tp.max_row+1):
    tp.cell(rr,3).alignment = Alignment(wrap_text=True, vertical='top')
dv3 = DataValidation(type='list', formula1='"Head coach,Both"', allow_blank=True); tp.add_data_validation(dv3); dv3.add('D2:D200')

# ---------- Team ----------
tm = wb.create_sheet('Team')
header(tm, ['Name (must match the Owner column)','Email','Send reminders (Yes/No)'], [34,36,14])
for n in ['Athletic Director','Jim']: tm.append([n, None, 'Yes'])
for rr in range(2, 21):
    for c in range(1,4): tm.cell(rr,c).fill = INPUT
dv4 = DataValidation(type='list', formula1='"Yes,No"', allow_blank=True); tm.add_data_validation(dv4); dv4.add('C2:C50')

# ---------- Settings ----------
se = wb.create_sheet('Settings')
rows = [('Settings', None), ('Yellow cells are inputs the reminder script reads. Keep them in these cells.', None),
        ('Remind owners this many days before a due date', 2),
        ('Warn this many days before a training expires', 60),
        ('Hour of the day for daily reminder emails (0 to 23)', 7),
        ('Also send a daily summary of every task to (email, optional)', None),
        ('Test mode: send every email to this address instead (clear it to go live)', None),
        ('Email subject', 'Coach onboarding reminders')]
for a, b in rows: se.append([a, b])
se['A1'].font = Font(name=F, size=14, bold=True); se['A2'].font = Font(name=F, size=10, italic=True)
for rr in range(3, 9):
    se.cell(rr,2).fill = INPUT; se.cell(rr,2).font = Font(name=F, size=10, color='0000FF'); se.cell(rr,1).font = Font(name=F, size=10)
    se.cell(rr,2).alignment = Alignment(horizontal='left')
se.column_dimensions['A'].width = 66; se.column_dimensions['B'].width = 36

# ---------- Email log ----------
lg = wb.create_sheet('Email log')
header(lg, ['When','Type','To','Tasks'], [20,10,50,8])
for rr in range(2, 500): lg.cell(rr,1).number_format = 'mmm d, yyyy h:mm am/pm'

for ws in wb.worksheets:
    for row in ws.iter_rows(min_row=2 if ws.title not in ('How to use','Settings') else 99):
        for c in row:
            c.font = Font(name=F, size=10, bold=c.font.bold, italic=c.font.italic, color=c.font.color)
wb.save('/tmp/claude-0/s/150059046762/scratchpad/build/Coach onboarding (test).xlsx')
print('ok')
