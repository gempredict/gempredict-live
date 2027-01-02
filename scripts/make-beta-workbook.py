"""Create the empty APP5 feedback workbook. Requires openpyxl to regenerate."""
import argparse
from pathlib import Path

from openpyxl import Workbook
from openpyxl.styles import Alignment, Font, PatternFill
from openpyxl.utils import get_column_letter
from openpyxl.worksheet.datavalidation import DataValidation

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("output", type=Path)
args = parser.parse_args()
book = Workbook()
book.remove(book.active)


def sheet(title, headings, widths):
    tab = book.create_sheet(title)
    tab.append(headings)
    tab.freeze_panes = "B2"
    tab.row_dimensions[1].height = 30
    for index, width in enumerate(widths, start=1):
        tab.column_dimensions[get_column_letter(index)].width = width
    for cell in tab[1]:
        cell.fill = PatternFill("solid", fgColor="252019")
        cell.font = Font(color="FFF6DF", bold=True)
        cell.alignment = Alignment(wrap_text=True, vertical="center")
    return tab


def choices(tab, column, values, end):
    validation = DataValidation(type="list", formula1='"' + ",".join(values) + '"', allow_blank=True)
    validation.showErrorMessage = True
    validation.errorTitle = "Choose a listed value"
    validation.error = "Use one of the choices for this column."
    tab.add_data_validation(validation)
    validation.add(f"{column}2:{column}{end}")


instructions = sheet("Start here", ["GemPredict APP5", "Owner instructions"], [26, 110])
for row in [
    ("Private workbook", "Keep this file private. Store the contact/consent register separately. Use codes B01–B20, with no names, photos, raw logs, credentials or platform transactions."),
    ("Roster", "One row per invited collector. Book a 7–10 day window. Start with 2–3 people after owner device acceptance."),
    ("Runs", "One row per first attempt, including abandoned cases. Use unique case codes for distinct physical cards. Record all incurred spend including failed attempts. Leave unknown costs blank."),
    ("Reviewed truth", "Mark Core and Exact only after independent review. Unresolved counts as a miss. Record professional grading comparisons only for linked blind raw-to-graded GR6 cases."),
    ("Modes", "Desktop simulation is for flow checks. Device rehearsal captures real-device timing without a live report. Authorized live is reserved for a separately approved provider run."),
    ("Interviews", "One row per participant code. Record a willingness to try a stated tier only after asking. Take no payment. Keep free text sanitized."),
    ("Scorecard", "Excel-compatible formulas recalculate on open. Counts are inputs to the readiness gates. Review eligibility, unique case IDs, failures and coverage before interpreting ratios."),
    ("Retention", "Review or delete after 30 days. Use the separate collector-feedback form for participants, and keep this consolidated workbook for authorized reviewers."),
]:
    instructions.append(row)
    instructions.row_dimensions[instructions.max_row].height = 34
    instructions.cell(instructions.max_row,2).alignment = Alignment(wrap_text=True, vertical="center")

roster = sheet("Roster", ["Participant", "Platform", "Collector focus", "Invite status"],
               [20, 18, 22, 23])
for i in range(1, 21):
    roster.append([f"B{i:02}"])
choices(roster, "B", ["iPhone", "Android"], 21)
choices(roster, "C", ["Sports", "Pokémon", "Both"], 21)
choices(roster, "D", ["Planned", "Invited", "Consented", "Withdrew", "Completed"], 21)

runs = sheet("Runs", [
    "Participant", "Case", "Mode", "Platform", "Outcome", "Capture seconds", "Submit-to-report seconds",
    "Core identity", "Exact printing", "Valid provider response", "GR6 eligible", "Grade interval",
    "Unsafe promotion", "Analysis cost USD", "Combined cost USD", "Blocked stage", "Sanitized note",
    "Real capture seconds", "Live report seconds", "Live analysis USD", "Live combined USD",
], [15, 15, 22, 14, 15, 17, 21, 18, 18, 18, 13, 18, 16, 16, 17, 23, 42, 19, 19, 19, 19])
last = 81
choices(runs,"C",["Desktop simulation","Device rehearsal","Authorized live"],last)
choices(runs,"D",["iPhone","Android","Browser"],last)
choices(runs,"E",["Usable","Blocked","Abandoned"],last)
for column in ["H","I"]:
    choices(runs,column,["Correct","Wrong","Unresolved","Not reviewed"],last)
for column in ["J","K","M"]:
    choices(runs,column,["Yes","No"],last)
choices(runs,"L",["In range","Outside range","Withheld","Not measured"],last)
choices(runs,"P",["Install","Camera","Auth","Upload","Analysis","Identity","Market","Economics","Collection","Billing"],last)
for row in range(2,last+1):
    for column, source, condition in [
        ("R","F",f'AND(OR(D{row}="iPhone",D{row}="Android"),OR(C{row}="Device rehearsal",C{row}="Authorized live"))'),
        ("S","G",f'AND(C{row}="Authorized live",E{row}="Usable")'),
        ("T","N",f'C{row}="Authorized live"'),
        ("U","O",f'C{row}="Authorized live"'),
    ]:
        runs[f"{column}{row}"] = f'=IF(AND({condition},ISNUMBER({source}{row})),{source}{row},"")'
    for column in ["N","O"]:
        runs[f"{column}{row}"].number_format = "0.000000"
for column in ["R","S","T","U"]:
    runs.column_dimensions[column].hidden = True
runs.auto_filter.ref = f"A1:Q{last}"

interviews = sheet("Interviews", ["Participant", "Completed interview", "Use again 1–5", "Price choice", "Gating objection", "Sanitized note"],
                   [16,20,17,18,28,48])
for i in range(1,21):
    interviews.append([f"B{i:02}"])
choices(interviews,"B",["Yes","No"],21)
choices(interviews,"C",["1","2","3","4","5"],21)
choices(interviews,"D",["$4.99","$9.99","Free only","Unsure"],21)

summary = sheet("Scorecard",["Metric","Observed","Target or interpretation"],[37,25,77])
live = f'Runs!C2:C{last},"Authorized live"'
usable = f'Runs!E2:E{last},"Usable"'
eligible = f'Runs!K2:K{last},"Yes"'
professional = f'Runs!L2:L{last}'
valid = f'Runs!J2:J{last},"Yes"'
pct = "0.0%"
small = '"Insufficient data"'
analytics = [
    ("Physical rehearsals", f'=COUNTIF(Runs!C2:C{last},"Device rehearsal")', "Count only. Keep these separate from live workflow results.", None),
    ("Authorized live first attempts", f"=COUNTIFS({live})", "At least 20 for the completion and cost gates.", None),
    ("Usable live report rate", f"=IFERROR(COUNTIFS({live},{usable})/B3,{small})", "At least 90% of all started authorized live attempts.", pct),
    ("Core reviewed cases", f'=SUM(COUNTIFS({live},Runs!H2:H{last},"Correct"),COUNTIFS({live},Runs!H2:H{last},"Wrong"),COUNTIFS({live},Runs!H2:H{last},"Unresolved"))', "At least 30 distinct reviewed cards before interpreting the target.", None),
    ("Core identity accuracy", f'=IFERROR(COUNTIFS({live},Runs!H2:H{last},"Correct")/B5,{small})', "At least 95%.", pct),
    ("Exact printing reviewed cases", f'=SUM(COUNTIFS({live},Runs!I2:I{last},"Correct"),COUNTIFS({live},Runs!I2:I{last},"Wrong"),COUNTIFS({live},Runs!I2:I{last},"Unresolved"))', "At least 30 distinct reviewed cards before interpreting the target.", None),
    ("Exact printing accuracy", f'=IFERROR(COUNTIFS({live},Runs!I2:I{last},"Correct")/B7,{small})', "At least 90%. Unresolved counts as a miss.", pct),
    ("Usable from valid provider response", f"=IFERROR(COUNTIFS({live},{valid},{usable})/COUNTIFS({live},{valid}),{small})", "At least 95%.", pct),
    ("GR6-eligible live cases", f"=COUNTIFS({live},{eligible})", "Independent holdout gate. At least 30 for any accuracy claim.", None),
    ("Issued intervals containing grade", f'=IFERROR(COUNTIFS({live},{eligible},{professional},"In range")/(COUNTIFS({live},{eligible},{professional},"In range")+COUNTIFS({live},{eligible},{professional},"Outside range")),{small})', "Target ≥80%, median width ≤2 from GR6, and review withholding.", pct),
    ("GR6 interval withheld", f'=COUNTIFS({live},{eligible},{professional},"Withheld")', "Count separately. Review reasons and denominator in GR6.", None),
    ("Unsafe promotions", f'=COUNTIF(Runs!M2:M{last},"Yes")', "Zero. Stop and investigate any confirmed grade, identity or financial promotion.", None),
    ("Real-device capture, median seconds", f'=IF(COUNT(Runs!R2:R{last})=0,{small},MEDIAN(Runs!R2:R{last}))', "At most 45 seconds from opening capture to both reviewed photos.", "0.0"),
    ("Live usable report, p90 seconds", f'=IF(COUNT(Runs!S2:S{last})=0,{small},PERCENTILE(Runs!S2:S{last},0.9))', "At most 45 seconds after submission. See completion separately.", "0.0"),
    ("Analysis cost entries", f"=COUNT(Runs!T2:T{last})", "Compare to started live attempts. Unknown charges remain blank.", None),
    ("Mean analysis cost", f"=IFERROR(AVERAGE(Runs!T2:T{last}),{small})", "At most $0.06. Include charged failed attempts.", "$0.000000"),
    ("Combined cost entries", f"=COUNT(Runs!U2:U{last})", "Compare to started live attempts. Unknown charges remain blank.", None),
    ("Mean combined cost", f"=IFERROR(AVERAGE(Runs!U2:U{last}),{small})", "At most $0.07. At least 20 authorized attempts with accounted cost.", "$0.000000"),
    ("Complete price interviews", '=COUNTIFS(Interviews!B2:B21,"Yes",Interviews!D2:D21,"<>")', "At least 10 with a recorded choice.", None),
    ("Willing at a stated price", f'=IFERROR((COUNTIFS(Interviews!B2:B21,"Yes",Interviews!D2:D21,"$4.99")+COUNTIFS(Interviews!B2:B21,"Yes",Interviews!D2:D21,"$9.99"))/B20,{small})', "At least 30%. Directional intent. No purchase occurred.", pct),
]
for label, formula, target, number_format in analytics:
    summary.append([label,formula,target])
    if number_format:
        summary.cell(summary.max_row,2).number_format = number_format
args.output.parent.mkdir(parents=True,exist_ok=True)
book.save(args.output)
