// Content of Bhoomani_Holdings_Sale_Deed_Upload_Template_v2.docx. Text in {{double braces}} is a merge field.
export const SALE_DEED_FILE = "/templates/Bhoomani_Holdings_Sale_Deed_Upload_Template_v2.docx";

const VENDOR_NOTE = "(Hereinafter referred to as the “VENDOR”, which expression shall, unless repugnant to the context or meaning thereof, mean and include its successors-in-interest and permitted assigns) **OF THE FIRST PART;**";
const VENDEE_NOTE = "(Hereinafter referred to as the “VENDEE”, which expression shall, unless repugnant to the context or meaning thereof, mean and include their heirs, executors, administrators, legal representatives, successors-in-interest, and permitted assigns) **OF THE SECOND PART.**";

export const saleDeed = {
  header: "Deed of Absolute Sale  |  Ref. No. {{deed_reference_no}}",
  title: "DEED OF ABSOLUTE SALE",
  subtitle: "(Dynamic Application Upload Template — Merge Fields Enabled)",
  glance: {
    heading: "DEED AT A GLANCE",
    // each row: [label, value, label, value]
    rows: [
      ["Deed Ref. No.", "{{deed_reference_no}}", "Date of Execution", "{{execution_day}} {{execution_month}} 20{{execution_year}}"],
      ["Survey No(s).", "{{survey_numbers}}", "Extent", "{{area_acres}} Ac. {{area_guntas}} Gts. / {{area_sq_yards}} Sq. Yds."],
      ["Location", "{{village}} Vge., {{mandal}} Mdl., {{district}} Dist.", "Sub-Registrar Office", "{{sub_registrar_office}}"],
      ["Sale Consideration", "Rs. {{sale_consideration_numeric}}/-", "e-Stamp Cert. No.", "{{estamp_certificate_no}}"]
    ]
  },
  intro: "**THIS DEED OF ABSOLUTE SALE** is made and executed on this {{execution_day}} day of {{execution_month}}, 20{{execution_year}}, at {{execution_place}}, Telangana, India:",
  vendor: {
    heading: "1. VENDOR (SELLER)",
    rows: [
      ["Entity Name:", "Bhoomani Holdings"],
      ["Represented by:", "Raghuvindh Bhoomani, Authorised Signatory, duly authorised vide Board Resolution / Authority Letter dated {{board_resolution_date}}"],
      ["CIN / PAN:", "12345678987654"],
      ["Address:", "1-21, Mudhigonda, 506122"],
      ["Email / Mobile:", "{{vendor_email}} / {{vendor_mobile}}"]
    ],
    note: VENDOR_NOTE
  },
  vendee: {
    heading: "2. VENDEE (PURCHASER)",
    rows: [
      ["Name / Entity Name:", "{{vendee_name}}"],
      ["S/o, D/o, W/o / Represented by:", "{{vendee_relation_or_rep}}"],
      ["Age / CIN / PAN:", "{{vendee_id_or_pan}}"],
      ["Aadhaar (last 4 digits only):", "{{vendee_aadhaar_last4}}"],
      ["Address:", "{{vendee_address}}"],
      ["Email / Mobile:", "{{vendee_email}} / {{vendee_mobile}}"]
    ],
    note: VENDEE_NOTE
  },
  recitalsHeading: "RECITALS (WHEREAS)",
  recitals: [
    ["1", "Ownership & Title", "The Vendor is the sole, absolute, and lawful owner in peaceful physical possession and enjoyment of all that piece and parcel of immovable property / project land bearing Survey No(s). {{survey_numbers}}, admeasuring {{area_acres}} Acres {{area_guntas}} Guntas / {{area_sq_yards}} Sq. Yards, situated at {{village}} Village, {{mandal}} Mandal, {{district}} District, Telangana State, more fully described in the Schedule of Property annexed hereto (hereinafter referred to as the “Scheduled Property”)."],
    ["2", "Derivation of Title", "The Vendor acquired absolute right, title, and interest over the Scheduled Property by virtue of a Registered Sale Deed / Patta / Title Document bearing Document No. {{link_doc_number}}, dated {{link_doc_date}}, registered at the Office of the Sub-Registrar, {{sub_registrar_office}}, and the Vendor’s name is duly mutated in the revenue records (Dharani / Bhu Bharati Portal) under Khata / Passbook No. {{khata_passbook_no}}."],
    ["3", "Authority of the Vendor", "The Vendor is a duly constituted entity competent to alienate the Scheduled Property. Its Board of Directors / competent authority, by Resolution dated {{board_resolution_date}}, has approved this sale and authorised Raghuvindh Bhoomani to execute, sign, and present this Deed for registration on its behalf."],
    ["4", "Encumbrance & Litigation Disclosure", "The Vendor has furnished an Encumbrance Certificate bearing No. {{ec_number}} for the period {{ec_period}}, and has declared that no suit, attachment, injunction, or proceeding is pending or threatened in respect of the Scheduled Property."],
    ["5", "Offer & Acceptance", "Due to business / project requirements, the Vendor decided to sell and convey the Scheduled Property free from all encumbrances, and the Vendee, after inspecting the title documents and physical boundaries, agreed to purchase the same for a total sale consideration of Rs. {{sale_consideration_numeric}}/- (Rupees {{sale_consideration_words}} only)."]
  ],
  witnessethHeading: "NOW THIS DEED OF ABSOLUTE SALE WITNESSETH AS FOLLOWS:",
  // each clause: [number, title, body, [sub-items as [label, text]]?, closing text?, payment table?]
  clauses: [
    ["1", "Sale Consideration & Receipt", "In pursuance of the aforesaid agreement and in consideration of the total sum of Rs. {{sale_consideration_numeric}}/- (Rupees {{sale_consideration_words}} only) paid by the Vendee to the Vendor through banking channels in the following manner:", null,
      "The Vendor hereby admits, acknowledges, and confirms full and final receipt of the entire sale consideration and acquits, releases, and discharges the Vendee forever from payment thereof.", {
        head: ["Sl.", "Amount", "Mode & Reference No.", "Date", "Drawn on (Bank)"],
        rows: [1, 2, 3].map((n) => [
          String(n),
          `Rs. {{payment_tranche_${n}_amount}}/-`,
          `RTGS / NEFT / Cheque / DD No. {{payment_tranche_${n}_ref}}`,
          `{{payment_tranche_${n}_date}}`,
          `{{payment_tranche_${n}_bank}}`
        ]),
        total: ["", "Rs. {{sale_consideration_numeric}}/-", "TOTAL — (Rupees {{sale_consideration_words}} only)", "", ""]
      }],
    ["2", "Tax Deducted at Source & Cash Compliance", "Where applicable, the Vendee has deducted tax at source at the prescribed rate under Section 393(1) [Table Sl. No. 3(i)] of the Income-tax Act, 2025 (corresponding to Section 194-IA of the Income-tax Act, 1961, for payments made before 1 April 2026), amounting to Rs. {{tds_amount}}/-, and has remitted the same vide Form No. 141 / Challan Ack. No. {{tds_challan_no}}, dated {{tds_challan_date}}; the Vendee shall furnish the corresponding TDS certificate to the Vendor. The Parties declare that no part of the sale consideration has been paid or received in cash in contravention of the Income-tax Act in force."],
    ["3", "Conveyance & Transfer of Title", "The Vendor doth hereby grant, convey, sell, transfer, and assign unto and to the use of the Vendee ALL THAT the Scheduled Property together with all ways, paths, passages, easements, water rights, wells, trees, structures, installations, fixtures, privileges, and appurtenances whatsoever belonging or appertaining thereto, TO HAVE AND TO HOLD the same unto the Vendee absolutely and forever, free from all encumbrances, mortgages, charges, liens, attachments, court litigations, or third-party claims."],
    ["4", "Delivery of Vacant & Peaceful Possession", "The Vendor has this day handed over actual, vacant, and peaceful physical possession of the Scheduled Property to the Vendee, along with all original link documents and title deeds pertaining exclusively to the Scheduled Property, as listed in Annexure A."],
    ["5", "Covenants & Warranties of the Vendor", "The Vendor hereby covenants, represents, and assures the Vendee that:", [
      ["(a)", "The Vendor has a good, valid, subsisting, and marketable title to the Scheduled Property and full legal authority to sell and convey the same;"],
      ["(b)", "The Scheduled Property is free from all prior sales, gifts, mortgages, leases, tenancies, revenue arrears, acquisition notices, or statutory dues up to the date of execution of this Deed;"],
      ["(c)", "The Scheduled Property is not subject to any prohibition, restriction, or notification (including any prohibited-property or assigned-land listing) that bars its alienation;"],
      ["(d)", "The Vendor has not created, and shall not create, any third-party right over the Scheduled Property, and all particulars furnished by the Vendor in this Deed and its Annexures are true and complete."]
    ]],
    ["6", "Indemnity", "If any defect in title or undisclosed claim prior to the date hereof is discovered, the Vendor shall indemnify and keep the Vendee harmless against all losses, costs, damages, and legal expenses incurred thereby, and shall, at its own cost, take all steps necessary to defend and perfect the Vendee’s title."],
    ["7", "Outgoings & Apportionment", "All land revenue, taxes, cesses, and other outgoings in respect of the Scheduled Property up to the date of this Deed shall be borne by the Vendor, and those accruing thereafter shall be borne by the Vendee."],
    ["8", "Mutation & Statutory Transfers", "The Vendee shall henceforth be entitled to get the Scheduled Property mutated and transferred in their name in all revenue, municipal, panchayat, electricity, and government records (including the Dharani / Bhu Bharati Portal), and the Vendor agrees to execute any no-objection declarations or applications required to effectuate such mutation within {{cooperation_days}} days of the Vendee’s written request."],
    ["9", "Further Assurances", "The Vendor shall, at the request and cost of the Vendee, execute all further deeds, documents, and assurances and do all acts reasonably required to give full effect to this Deed."],
    ["10", "Stamp Duty & Registration Expenses", "All costs towards stamp duty, registration fees, transfer duty, and incidental legal charges for the execution and registration of this Sale Deed have been borne and paid by the Vendee, being stamp duty of Rs. {{stamp_duty_amount}}/- (e-Stamp Certificate No. {{estamp_certificate_no}}) and registration fee of Rs. {{registration_fee_amount}}/-."],
    ["11", "Registration Formalities", "The Parties consent to the capture of photographs, biometrics, and identity verification as required by the registering authority, and confirm that the particulars furnished by them for registration are true and correct."],
    ["12", "Governing Law & Jurisdiction", "This Deed shall be governed by the laws of India. The Parties shall first endeavour to resolve any dispute amicably, failing which the courts at {{jurisdiction_city}}, Telangana shall have exclusive jurisdiction. If any provision of this Deed is held invalid, the remaining provisions shall continue in full force."]
  ],
  schedule: {
    heading: "SCHEDULE OF PROPERTY",
    body: "All that piece and parcel of land / project site bearing Survey No(s). {{survey_numbers}}, admeasuring {{area_acres}} Acres {{area_guntas}} Guntas / {{area_sq_yards}} Sq. Yards, situated at {{village}} Village, {{mandal}} Mandal, {{district}} District, Telangana State, falling under the registration jurisdiction of the Sub-Registrar Office, {{sub_registrar_office}}, and bounded as follows:",
    boundaries: [["NORTH", "{{boundary_north}}"], ["SOUTH", "{{boundary_south}}"], ["EAST", "{{boundary_east}}"], ["WEST", "{{boundary_west}}"]]
  },
  witnessClause: "**IN WITNESS WHEREOF**, the Vendor and the Vendee have signed and executed this Deed of Absolute Sale on the day, month, and year first above written, in the presence of the following witnesses:",
  signatures: {
    vendor: { before: ["**VENDOR (SELLER)**", "**For Bhoomani Holdings**"], after: ["**Raghuvindh Bhoomani**", "Authorised Signatory", "Company Seal (if any)"] },
    vendee: { before: ["**VENDEE (PURCHASER)**", "Signature:"], after: ["Name: **{{vendee_name}}**", "ID / PAN: **{{vendee_id_or_pan}}**"] }
  },
  photoBoxes: ["Vendor — Photograph", "Vendor — Left Thumb Impression", "Vendee — Photograph", "Vendee — Left Thumb Impression"],
  witnesses: [1, 2].map((n) => ({
    n,
    rows: [`Name: {{witness_${n}_name}}`, `Address: {{witness_${n}_address}}`, `ID Proof (Aadhaar last 4 / Voter ID): {{witness_${n}_id}}`]
  })),
  annexure: {
    heading: "ANNEXURE A — DOCUMENTS DELIVERED TO THE VENDEE",
    head: ["Sl.", "Document", "Reference / Particulars"],
    rows: [
      ["1", "Original link document / title deed", "Doc. No. {{link_doc_number}}, dated {{link_doc_date}}"],
      ["2", "Revenue record — Passbook / Khata (Dharani / Bhu Bharati)", "{{khata_passbook_no}}"],
      ["3", "Encumbrance Certificate", "{{ec_number}} — {{ec_period}}"],
      ["4", "Board Resolution / Authority Letter of Vendor", "Dated {{board_resolution_date}}"],
      ["5", "TDS challan-cum-statement (Form No. 141) and acknowledgement", "{{tds_challan_no}}, dated {{tds_challan_date}}"],
      ["6", "e-Stamp Certificate", "{{estamp_certificate_no}}"],
      ["7", "Location sketch / survey map of Scheduled Property", "{{location_sketch_ref}}"]
    ]
  },
  officeUse: {
    heading: "FOR OFFICE USE — SUB-REGISTRAR ENDORSEMENT",
    body: "Presented on ____ / ____ / ________    Doc. No. ________ of 20____    Book I    Sub-Registrar: ________________"
  },
  footer: "Initials:  Vendor ______    Vendee ______"
};
