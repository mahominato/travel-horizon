import React, { useState, useEffect, useRef, useMemo, useId } from "react";
import { Menu, X, MapPin, ArrowLeftRight, CalendarDays, Users, Minus, Plus, Search, Clock, Sun, Mountain, Star, ShieldCheck, Wallet, Lightbulb, Phone, FileCheck, CheckCircle2, AlertTriangle, Bus, Car, Plane, User, Compass, Heart, Info, ArrowRight, Globe, Languages, CreditCard, Lock, Download, FileText, Receipt, Ticket, RefreshCw, Loader2, Undo2, Hourglass, PhoneCall, Mail, CalendarCheck, XCircle, ClipboardList } from "lucide-react";

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

const LOCALES = { en: "en-GB", ru: "ru-RU" };

function ruPlural(n, forms) {
  const m10 = n % 10;
  const m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return forms[0];
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return forms[1];
  return forms[2];
}

function addDays(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d;
}

function isoDate(d) {
  const local = new Date(d.getTime() - d.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
}

function formatDate(iso, lang) {
  if (!iso) return "";
  return new Date(iso + "T00:00:00").toLocaleDateString(LOCALES[lang], {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function formatNumber(n, lang) {
  return new Intl.NumberFormat(LOCALES[lang]).format(n);
}

function formatUsd(n, lang) {
  return new Intl.NumberFormat(LOCALES[lang], { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n);
}

function prefersReducedMotion() {
  return typeof window !== "undefined" && window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function scrollToSection(id) {
  const el = document.getElementById(id);
  if (el) el.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth", block: "start" });
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/* ------------------------------------------------------------------ */
/* Translations                                                        */
/* ------------------------------------------------------------------ */

const T = {
  en: {
    nav: { explore: "Explore", tours: "Tours", process: "How to book", orders: "My bookings", info: "Travel Info", about: "About" },
    header: {
      home: "NomadBooking home",
      mainNav: "Main navigation",
      language: "Language",
      signIn: "Sign in",
      signOut: "Sign out",
      book: "Book a trip",
      openMenu: "Open menu",
      closeMenu: "Close menu",
      hi: (n) => `Hi, ${n}`,
    },
    hero: {
      eyebrow: "Kyrgyzstan · Peaks up to 7,439 m",
      title: "Find your way to the wild heart of Kyrgyzstan.",
      sub: "Cross alpine passes, sleep in a yurt beside a high lake, and plan every leg of the journey in one place.",
      scene: "Illustration of snow-capped Tian Shan peaks above a lake, with yurts on the shore",
      cta: "Browse tours",
    },
    search: {
      title: "Plan a route",
      hint: "Buses, shared taxis, transfers and flights between Kyrgyz cities.",
      from: "Origin",
      to: "Destination",
      dates: "Dates",
      depart: "Departure",
      ret: "Return (optional)",
      pax: "Passengers",
      swap: "Swap origin and destination",
      less: "Remove a passenger",
      more: "Add a passenger",
      submit: "Search routes",
      errors: {
        same: "Choose a destination different from the origin.",
        departRequired: "Choose a departure date.",
        departPast: "Departure can’t be in the past.",
        returnBefore: "Return must be on or after the departure date.",
      },
      heading: "Available routes",
      paxCount: (n) => `${n} passenger${n === 1 ? "" : "s"}`,
      oneWay: "One way",
      returnOn: (d) => `Return ${d}`,
      roadKm: (km) => `About ${km} km by road`,
      duration: (h, m) => (m ? `${h} h ${m} min` : `${h} h`),
      modes: {
        minibus: "Minibus (marshrutka)",
        taxi: "Shared taxi",
        transfer: "Private transfer",
        flight: "Domestic flight",
      },
      notes: {
        minibus: "Departs 07:00, 09:30 and 13:00 from the main bus station",
        taxi: "Leaves when all seats are filled, from 06:00",
        transfer: "Door to door, at a time you choose",
        flight: "From Manas International Airport",
      },
      perPerson: "per person",
      perVehicle: "per vehicle",
      total: (n) => `Total for ${n}`,
      select: "Select",
      selected: "Selected",
      sample: "Sample schedules and fares for this prototype. No seats are held.",
      chosen: (mode) => `${mode} added to your trip plan. This is a simulation, so nothing has been reserved.`,
      som: "KGS",
    },
    tours: {
      eyebrow: "Destinations & tours",
      title: "Where the road takes you",
      sub: "Lakes at 3,000 m, Silk Road stonework and juniper gorges an hour from the capital. Pick a theme to narrow the list.",
      filterLabel: "Filter destinations",
      filters: { all: "All", adventure: "Adventure", culture: "Culture", lakes: "Lakes", relaxation: "Relaxation" },
      days: (n) => `${n} day${n === 1 ? "" : "s"}`,
      duration: "Duration",
      season: "Best season",
      altitude: "Altitude",
      from: "From",
      perPerson: "per person",
      sample: "Sample price",
      bookNow: "Book Now",
      count: (n) => `${n} destination${n === 1 ? "" : "s"}`,
      rating: (r) => `Rated ${r} out of 5`,
      m: "m",
    },
    info: {
      eyebrow: "Travel info",
      title: "Before you go",
      sub: "Quick guidance for a first trip. Always confirm entry rules and local details with official sources.",
      visa: {
        title: "Visa requirements",
        body: "Citizens of many countries, including EU member states, the UK, the US, Canada and Australia, can visit visa-free for up to 60 days. Many other nationalities can apply online for an e-visa. Your passport should be valid for at least six months after arrival.",
        note: "Entry rules change. Check the current requirements for your nationality with the official e-visa portal or a Kyrgyz embassy before you book.",
      },
      money: {
        title: "Currency and money",
        points: [
          "The local currency is the Kyrgyzstani som (KGS).",
          "Cash is essential outside Bishkek, Osh and Karakol. Carry small notes for taxis, markets and guesthouses.",
          "Exchange at banks or licensed exchange offices. Clean, recent US dollar and euro notes get the best rates.",
          "Cards work in many city hotels, restaurants and supermarkets. ATMs are common in cities and rare in the mountains.",
          "Rates move daily, so check today’s rate in your banking app before you exchange.",
        ],
      },
      tips: {
        title: "Local tips",
        points: [
          ["Altitude", "Son-Kul and Tash Rabat sit above 3,000 m. Spend a night lower down first, drink plenty of water and take it slowly."],
          ["Weather", "Mountain weather changes fast. Pack layers and a rain shell, even in July."],
          ["Customs", "Take off your shoes in a yurt or home. Accept tea and bread when offered, and never put bread upside down or on the ground."],
          ["Dress", "Cover shoulders and knees at mosques and in rural villages."],
          ["Transport", "Minibuses leave when full. Agree a taxi fare before you set off, or use a ride-hailing app in cities."],
        ],
      },
      emergency: {
        title: "Emergency contacts",
        items: [
          ["112", "Unified emergency line"],
          ["101", "Fire"],
          ["102", "Police"],
          ["103", "Ambulance"],
        ],
        embassy: "Your embassy",
        embassyNote: "Save your country’s embassy number before you travel.",
        note: "These are the numbers commonly listed for Kyrgyzstan. They are shown for reference only and have not been verified by this prototype. Confirm them with your hotel or embassy when you arrive.",
      },
    },
    about: {
      eyebrow: "About",
      title: "Travel planned with local hosts",
      body: "NomadBooking is a prototype for a platform that connects travelers with drivers, guides and yurt-camp families across Kyrgyzstan. The idea is simple: clear prices, honest information and trips that support the communities you visit.",
      points: [
        ["Local hosts", "Guides, drivers and guesthouses from the regions you visit."],
        ["Clear pricing", "You see the full estimate before you confirm anything."],
        ["Your language", "Switch between English and Russian at any time."],
      ],
    },
    booking: {
      title: "Book your trip",
      close: "Close",
      steps: ["Tour", "Contacts", "Payment", "Booking"],
      stepsLabel: "Booking progress",
      program: "Program",
      day: (n) => `Day ${n}`,
      reviews: "Reviews",
      reviewsCount: (n) => `${n} reviews`,
      sampleReviews: "Sample reviews",
      date: "Travel date",
      travelers: "Travelers",
      travelersN: (n) => `${n} traveler${n === 1 ? "" : "s"}`,
      less: "Remove a traveler",
      more: "Add a traveler",
      seats: {
        title: "Availability",
        group: (n) => `Group of up to ${n}`,
        ok: (n) => `${n} seats left on this date.`,
        few: (n) => `Only ${n} ${n === 1 ? "seat" : "seats"} left on this date.`,
        short: (n, need) => `Only ${n} ${n === 1 ? "seat" : "seats"} left, and you need ${need}.`,
        none: "No seats left on this date.",
        alts: "Nearest dates with enough seats:",
        noAlts: "No dates with enough seats in the next two months.",
        waitlist: "Join the waitlist via a manager",
      },
      name: "Lead traveler’s full name",
      email: "Email",
      phone: "Phone",
      namePh: "e.g. Aida Bekova",
      emailPh: "name@example.com",
      phonePh: "+996 555 123 456",
      phoneHint: "For SMS updates and a call from the manager.",
      source: "How did you hear about us?",
      sourcePh: "Choose an option",
      sources: { instagram: "Instagram", tiktok: "TikTok", google: "Google", friends: "Friends or family", other: "Other" },
      sourceAuto: "Filled in from the ad link you followed.",
      agree: "I accept the tour contract (public offer) and agree to the processing of my personal data.",
      waitlistNote: "There are not enough seats on your date. Send your contacts and a manager will offer the nearest options.",
      method: "Payment method",
      methods: {
        full: { title: "Full payment", body: "Pay the whole amount online by card now. The voucher is issued at once." },
        deposit: {
          title: "Deposit 30%",
          body: (d) => `Pay 30% now to secure the seats and the rest by ${d}.`,
          off: "Not available when departure is 7 days away or less.",
        },
        manager: { title: "Via a manager", body: "Pay nothing now. A manager calls within 30 minutes to agree how and when you pay." },
      },
      estimate: "Price",
      sampleTag: "Sample pricing",
      line: (price, n) => `${price} × ${n} traveler${n === 1 ? "" : "s"}`,
      total: "Total",
      sampleNote: "Prices are illustrative and do not reflect real tour rates.",
      dueNow: "Due now",
      balance: "Balance",
      balanceBy: (d) => `by ${d}`,
      hold: "Seats are held for 15 minutes while you pay.",
      next: "Continue",
      back: "Back",
      toPayment: (a) => `Go to payment · ${a}`,
      sendRequest: "Send request",
      cancel: "Cancel",
      fix: "Check the highlighted fields and try again.",
      errors: {
        dateRequired: "Choose a travel date.",
        datePast: "Choose today or a later date.",
        seats: "Not enough seats on this date. Pick another date or join the waitlist.",
        nameRequired: "Enter the lead traveler’s name.",
        emailRequired: "Enter an email for the confirmation.",
        emailInvalid: "Check the email format, for example name@example.com.",
        phoneRequired: "Enter a phone number for SMS and the manager’s call.",
        phoneInvalid: "Check the phone number, for example +996 555 123 456.",
        agree: "Accept the contract to continue.",
      },
      paidTitle: "Booking confirmed",
      paidBody: (name, email) => `Thank you, ${name}. The confirmation and documents were sent to ${email} and by SMS.`,
      depositTitle: "Seats secured with a deposit",
      depositBody: (name, amount, date) =>
        `Thank you, ${name}. Pay the balance of ${amount} by ${date} in My bookings. The voucher is issued after full payment.`,
      managerTitle: "Request sent to a manager",
      managerBody: (name) => `Thank you, ${name}. A manager will call you within 30 minutes (9:00–21:00) to agree the payment terms.`,
      waitlistTitle: "You are on the waitlist",
      waitlistBody: (name) => `Thank you, ${name}. A manager will call you when seats free up, or offer another date.`,
      opFailTitle: "The operator could not confirm your seat",
      opFailBody: (amount, last4) =>
        `The payment was cancelled automatically. ${amount} will return to the card •••• ${last4} within 3–10 business days. The details were sent by email.`,
      otherDate: "Choose another date",
      ref: "Order",
      trip: "Trip",
      when: "Date",
      who: "Travelers",
      methodLabel: "Payment",
      status: "Status",
      paid: "Paid",
      sim: "This prototype simulates booking and payment. No money is charged and no seats are reserved.",
      done: "Done",
      myBookings: "Open My bookings",
    },
    pay: {
      title: "Card payment",
      amount: "Amount to pay",
      accepted: "Accepted cards",
      brands: { visa: "Visa", mastercard: "Mastercard", elcart: "Elcart" },
      number: "Card number",
      expiry: "Valid thru",
      expiryPh: "MM/YY",
      cvc: "CVC / CVV",
      holder: "Cardholder name",
      holderPh: "AIDA BEKOVA",
      holdUntil: (time) => `Seats are held until ${time}.`,
      secure: "Card details go straight to the acquiring bank over an encrypted connection and are never stored on this site.",
      submit: (a) => `Pay ${a}`,
      back: "Back",
      testTitle: "Test cards for the demo",
      test: [
        ["4242 4242 4242 4242", "Visa, successful payment"],
        ["5555 5555 5555 4444", "Mastercard, successful payment"],
        ["9417 0000 0000 0008", "Elcart, successful payment"],
        ["4000 0000 0000 0002", "Declined by the bank"],
        ["4000 0000 0000 9995", "Insufficient funds"],
        ["4000 0000 0000 0119", "Operator can’t confirm the seat"],
      ],
      testNote: "Use any future expiry date and any 3 digits for CVC.",
      errors: {
        number: "Check the card number.",
        brand: "We accept Visa, Mastercard and Elcart cards.",
        expiry: "Enter the expiry date as MM/YY.",
        expired: "This card has expired.",
        cvc: "Enter the 3-digit code from the back of the card.",
        holder: "Enter the name as it appears on the card.",
      },
      secureTitle: "3-D Secure confirmation",
      secureBank: "Your bank",
      secureBody: (amount, last4) => `Confirm the payment of ${amount} from the card •••• ${last4} with the code from the SMS.`,
      secureDemo: (code) => `Demo SMS from your bank: code ${code}`,
      code: "SMS code",
      confirm: "Confirm",
      cancelPay: "Cancel payment",
      codeErr: "Enter the code from the SMS.",
      processing: "Processing your booking",
      steps: {
        payment: "Checking the payment status with the bank",
        order: "Updating the order status",
        operator: "Confirming the seat with the tour operator",
        notify: "Sending email and SMS to the customer, Telegram to the manager",
        docs: "Issuing the receipt, contract, voucher and trip information",
      },
      opDeclined: "The operator declined: no seat available",
      failTitle: "Payment failed",
      fail: {
        declined: "The bank declined the payment.",
        funds: "There are not enough funds on the card.",
        "3ds": "3-D Secure confirmation failed: the code was incorrect.",
        cancelled: "You cancelled the payment.",
      },
      failBody: (time) => `No money was charged. The order is saved as “Awaiting payment” and the seats are held until ${time}.`,
      failBodyBalance: "No money was charged. The balance is still due.",
      retry: "Try again",
      otherMethod: "Choose another method",
      manager: "Ask a manager to call",
    },
    orders: {
      eyebrow: "My bookings",
      title: "Your orders",
      sub: "Every order shows its current status. It changes after each payment, confirmation, cancellation or refund.",
      empty: "No bookings yet. Choose a tour in the catalog and it will appear here.",
      browse: "Browse tours",
      statuses: {
        awaiting: "Awaiting payment",
        expired: "Hold expired",
        manager: "Manager request",
        waitlist: "Waitlist",
        deposit: "Deposit paid",
        paid: "Paid in full",
        cancelled: "Cancelled",
        operatorRefund: "Cancelled by operator",
      },
      methods: { full: "Full payment", deposit: "Deposit 30%", manager: "Via a manager" },
      total: "Total",
      paid: "Paid",
      holdUntil: (time) => `Seats are held until ${time}. Pay before then or the seats return to sale.`,
      expiredNote: "The 15-minute hold expired and the seats were released. Book again to choose a date.",
      balanceDue: (amount, date) => `Balance of ${amount} is due by ${date}.`,
      managerNote: "A manager will call you within 30 minutes (9:00–21:00).",
      waitlistNote: "A manager will call you when seats free up.",
      refundNote: (amount, last4) => `Refund of ${amount} to the card •••• ${last4}, 3–10 business days.`,
      noRefund: "Nothing to refund.",
      voucherLater: "The voucher is issued after full payment.",
      pay: "Pay now",
      payBalance: "Pay the balance",
      cancel: "Cancel booking",
      history: "Order history",
      events: {
        created: "Order created",
        held: "Seats held for 15 minutes",
        payFailed: "Payment failed, nothing charged",
        paid: "Payment received",
        depositPaid: "Deposit received",
        operatorConfirmed: "Seat confirmed by the operator",
        operatorRejected: "Operator declined the booking",
        notified: "Email and SMS sent, manager notified in Telegram",
        docs: "Documents issued",
        balancePaid: "Balance received",
        managerRequest: "Request sent to a manager in Telegram",
        waitlist: "Added to the waitlist",
        cancelled: "Cancelled by the customer",
        refund: "Refund sent to the card",
      },
      payTitle: "Pay for the booking",
      payBalanceTitle: "Pay the balance",
      paidOk: "Payment received. The order status is updated and the documents are ready.",
    },
    cancel: {
      title: "Cancel booking",
      daysLeft: (n) => `${n} ${n === 1 ? "day" : "days"} before departure`,
      policy: "Cancellation policy",
      rules: [
        ["14 days or more", "full refund"],
        ["7–13 days", "50% of the price is retained"],
        ["less than 7 days", "no refund"],
      ],
      paid: "Paid",
      penalty: "Retained",
      refund: "Refund",
      toCard: (last4) => `The refund goes to the card •••• ${last4} within 3–10 business days.`,
      nothingPaid: "Nothing has been paid for this order, so cancelling is free.",
      confirm: "Cancel booking",
      keep: "Keep booking",
    },
    docs: {
      title: "Documents",
      names: { receipt: "Payment receipt", contract: "Tour contract", voucher: "Voucher", info: "Trip information" },
      files: { receipt: "receipt", contract: "contract", voucher: "voucher", info: "trip-info" },
      view: "View",
      hide: "Hide",
      download: "Download",
      build: {
        receipt: (c) => [
          "NOMADBOOKING · PAYMENT RECEIPT",
          `Order: ${c.ref}`,
          `Issued: ${c.issued}`,
          "",
          `Service: tour “${c.tour}”, ${c.days}`,
          `Travel date: ${c.date}`,
          `Travelers: ${c.travelers}`,
          `Customer: ${c.name}`,
          "",
          `Card: ${c.card}`,
          `Paid: ${c.paid} of ${c.total}`,
          c.balanceLeft ? `Balance due: ${c.balance} by ${c.balanceDate}` : "Paid in full",
          "",
          "Demonstration document. No real payment was made.",
        ],
        contract: (c) => [
          "TOUR SERVICES CONTRACT (PUBLIC OFFER ACCEPTANCE)",
          `No. ${c.ref} of ${c.created}`,
          "",
          "Organizer: NomadBooking (demo), acting for the local tour operator.",
          `Customer: ${c.name}, ${c.email}, ${c.phone}`,
          "",
          `1. Subject: tour “${c.tour}” (${c.region}), ${c.days}, starting ${c.date}, for ${c.travelers} traveler(s).`,
          `2. Price: ${c.total}. Payment: ${c.method}.`,
          c.deposit
            ? `3. A 30% deposit secures the seats. The balance is due by ${c.balanceDate}.`
            : "3. The price is paid in full at booking.",
          "4. Cancellation by the customer: 14 or more days before departure, full refund; 7–13 days, 50% of the price is retained; less than 7 days, no refund.",
          "5. If the operator cannot provide the tour, the customer receives a full refund.",
          "6. Refunds are made to the card used for payment within 3–10 business days.",
          "",
          "Demonstration document, not legally binding.",
        ],
        voucher: (c) => [
          "TRAVEL VOUCHER",
          `No. ${c.ref}`,
          "",
          `Tour: ${c.tour}`,
          `Region: ${c.region}`,
          `Start: ${c.date} · ${c.days}`,
          `Travelers: ${c.travelers} · lead traveler ${c.name}`,
          "Status: paid in full",
          "",
          "Show this voucher to your guide, printed or on your phone.",
          "The guide confirms the meeting point and time one day before departure.",
          "",
          "Demonstration document.",
        ],
        info: (c) => [
          `TRIP INFORMATION · ${c.tour}`,
          "",
          `Region: ${c.region}`,
          `Altitude: ${c.altitude} m · best season: ${c.season}`,
          "",
          "Program:",
          ...c.program.map((p, i) => `Day ${i + 1}. ${p}`),
          "",
          "Bring: passport, warm layers and a rain shell, sturdy shoes, sun protection, cash in som.",
          "Emergency number in Kyrgyzstan: 112.",
          "The guide will call you one day before departure.",
        ],
      },
    },
    process: {
      eyebrow: "How booking works",
      title: "From an ad to a confirmed booking",
      sub: "The full path of a customer on NomadBooking: what the customer does, how the website responds and what each step produces.",
      actorsTitle: "Who takes part",
      actors: [
        ["Customer", "Finds the tour, books, pays, gets the documents, can cancel."],
        ["Website", "Shows tours, checks seats, takes the order, tracks statuses, issues documents."],
        ["Manager", "Gets every new order in Telegram, calls customers who chose payment via a manager or the waitlist."],
        ["Bank (payment gateway)", "Accepts Visa, Mastercard and Elcart, runs 3-D Secure, confirms payments and makes refunds."],
        ["Tour operator", "Owns the seats on each date and confirms every paid booking."],
      ],
      goalsTitle: "Goals and how we measure them",
      goalsCols: { goal: "Goal", measure: "How we measure", target: "Target" },
      goals: [
        ["Ads bring interested visitors", "Visitors from ads who open a tour’s booking window", "30%"],
        ["Visitors complete checkout", "Orders created per 100 visits", "5"],
        ["Payments go through", "Share of successful card payments on the first try", "90%"],
        ["Managers answer fast", "Time from a request to the manager’s call", "≤ 30 min"],
        ["Customers get documents at once", "Paid orders with documents issued automatically", "100%"],
      ],
      journeyTitle: "Customer journey",
      cols: { step: "Step", client: "Customer", site: "Website", result: "Result" },
      steps: [
        [
          "Sees an ad",
          "Notices a tour ad on Instagram, TikTok, Google or another site and taps it.",
          "The ad link carries a utm_source tag. The site reads it and saves it with the future order.",
          "The customer is on the site and the ad channel is known.",
        ],
        [
          "Opens the website",
          "Lands on the home page in English or Russian.",
          "Shows the route planner and the tour catalog and remembers the language.",
          "The customer sees the offer.",
        ],
        [
          "Browses the catalog",
          "Looks at photos, the day-by-day program, price and reviews, and filters by theme.",
          "Shows tour cards with rating and price. The booking window shows the program and reviews.",
          "A tour is chosen.",
        ],
        [
          "Chooses the trip",
          "Picks the date and the number of travelers.",
          "Recalculates the price at once: price × travelers.",
          "A draft booking with a total.",
        ],
        [
          "Checks availability",
          "Sees how many seats are left on the date.",
          "Checks the operator’s seats for that date. If there are too few, offers the nearest dates or the waitlist.",
          "Seats are available, or another date or the waitlist is chosen.",
        ],
        [
          "Checks out",
          "Enters name, email and phone, says where they heard about us and accepts the contract.",
          "Validates every field and creates the order with a unique number.",
          "Order NB-XXXXXX is created.",
        ],
        [
          "Chooses how to pay",
          "Full payment, a 30% deposit or payment via a manager.",
          "Shows the amount due now and the balance deadline, and holds the seats for 15 minutes.",
          "Status “Awaiting payment” or “Manager request”.",
        ],
        [
          "Pays",
          "Enters card details and confirms with the 3-D Secure SMS code.",
          "Sends the payment to the bank and waits for its answer.",
          "Status “Paid in full” or “Deposit paid”, or an error with a retry.",
        ],
        [
          "Gets the confirmation",
          "Receives an email and SMS with the documents and sees the order in My bookings.",
          "Confirms the seat with the operator and issues the receipt, contract, voucher and trip information.",
          "The booking is confirmed.",
        ],
      ],
      methodsTitle: "Payment methods",
      methods: [
        ["Full payment", "The customer pays 100% of the price online by card.", "The voucher is issued right after payment."],
        [
          "Deposit",
          "The customer pays 30% to secure the seats. The balance is paid online in My bookings no later than 7 days before departure.",
          "Only when departure is more than 7 days away. The voucher is issued after full payment.",
        ],
        [
          "Via a manager",
          "The customer leaves a request without paying. A manager calls within 30 minutes (9:00–21:00), agrees the terms (bank transfer, cash at the office, group discount) and sends a payment link.",
          "Seats are confirmed after payment.",
        ],
      ],
      cardTitle: "Paying by bank card",
      cardPoints: [
        [
          "Can customers pay by card on the site?",
          "Yes. The card form opens on the payment page of the acquiring bank (the payment gateway). The site never sees or stores the full card number, and the gateway is PCI DSS certified.",
        ],
        [
          "Payment systems",
          "Visa, Mastercard and Elcart, the national payment system of Kyrgyzstan. Prices are shown in US dollars, and the card is charged in som at the bank’s rate on the day of payment.",
        ],
        [
          "How a successful payment is confirmed",
          "The customer confirms the payment with a one-time 3-D Secure code from their bank. The bank sends the result to the site’s server (callback). The site checks the order number, amount and signature, and only then marks the order as paid.",
        ],
      ],
      casesTitle: "When something goes wrong",
      cases: [
        [
          "Payment error",
          "Declined by the bank, insufficient funds or a wrong 3-D Secure code. Nothing is charged. The site shows the reason, keeps the order “Awaiting payment” with the seats held for 15 minutes, and offers to retry, use another card, change the method or call a manager.",
        ],
        [
          "Abandoned payment",
          "If the customer closes the page, the order waits in My bookings. After 15 minutes the hold expires and the seats return to sale.",
        ],
        [
          "Order cancellation",
          "The customer cancels in My bookings. The site calculates the refund by the policy: 14+ days before departure, full refund; 7–13 days, 50% of the price retained; under 7 days, no refund.",
        ],
        [
          "Refund",
          "The money goes back to the same card through the payment gateway within 3–10 business days. If the operator cannot confirm the seat, the full payment is refunded automatically.",
        ],
      ],
      confirmTitle: "After payment the system",
      confirm: [
        ["Checks the payment status", "Waits for the bank’s callback and verifies the amount."],
        ["Updates the order status", "“Paid in full” or “Deposit paid”, with a time stamp in the order history."],
        ["Confirms the seat", "Sends the booking to the tour operator and waits for confirmation."],
        ["Notifies the customer", "Email and SMS with the order number and next steps; the manager gets the order in Telegram."],
        ["Issues the documents", "Receipt, contract, voucher and trip information, also in My bookings."],
      ],
      flowTitle: "Process flowchart",
      flowSub: "Customer and system actions, including the alternative scenarios: no seats, failed payment, operator refusal, cancellation and refund.",
      flowScroll: "Scroll sideways to see the whole chart.",
      flowLabel: "Flowchart of buying a tour on the website",
      legend: {
        client: "Customer action",
        system: "Website / system",
        decision: "Check or choice",
        alt: "Alternative scenario",
        end: "Successful result",
        stop: "Order closed",
      },
      flow: {
        start: ["Customer sees an ad", "Instagram · TikTok · Google"],
        visit: ["Opens the website,", "ad source (UTM) is saved"],
        browse: ["Browses the catalog: photos,", "program, price, reviews"],
        choose: ["Chooses the tour, date", "and number of travelers"],
        seats: ["Seats", "available?"],
        noSeats: ["Nearest dates with seats", "or a waitlist request"],
        contacts: ["Enters contacts,", "accepts the contract"],
        method: ["Payment", "method?"],
        manager: ["Request to a manager:", "call within 30 minutes,", "payment terms agreed"],
        card: ["Card payment: Visa / Mastercard / Elcart", "3-D Secure · seats held 15 min"],
        paid: ["Payment", "successful?"],
        payFail: ["Error shown, nothing charged;", "order “Awaiting payment”"],
        status: ["Order status updated:", "“Paid in full” / “Deposit paid”"],
        operator: ["Operator confirms", "the seat?"],
        opFail: ["Automatic refund to the card,", "other dates offered"],
        opEnd: ["Order cancelled,", "refund in 3–10 days"],
        notify: ["Email and SMS", "sent to the customer"],
        docs: ["Documents: receipt, contract,", "voucher, trip information"],
        done: ["Booking confirmed", "(deposit: balance 7 days before)"],
        cancel: ["Customer", "cancels?"],
        refund: ["Refund by policy: 14+ d 100%,", "7–13 d 50%, under 7 d 0%"],
        refundEnd: ["Status “Cancelled”,", "refund to the same card"],
        trip: ["The trip takes place"],
      },
      edges: {
        yes: "yes",
        no: "no",
        other: "another date",
        waitlist: "waitlist",
        manager: "manager",
        fullDeposit: "full / 30%",
        link: "payment link",
        retry: "retry",
        later: "before the trip",
      },
    },
    signin: {
      title: "Sign in",
      body: "This is a demo account. No password is needed and nothing is stored outside this page.",
      name: "Your name",
      email: "Email (optional)",
      submit: "Continue",
      cancel: "Cancel",
      errName: "Enter your name to continue.",
    },
    toasts: {
      paid: (ref) => `Booking ${ref} is confirmed. Documents were sent by email (simulation).`,
      deposit: (ref) => `Deposit for ${ref} received. Your seats are secured (simulation).`,
      manager: (ref) => `Request ${ref} sent. A manager will call you (simulation).`,
      waitlist: (ref) => `Request ${ref} is on the waitlist (simulation).`,
      awaiting: (ref) => `Order ${ref} is awaiting payment. Seats are held for 15 minutes.`,
      cancelled: (ref) => `Booking ${ref} is cancelled.`,
      operatorRefund: (ref) => `Order ${ref} was cancelled by the operator. The refund is on its way.`,
    },
    dismiss: "Dismiss",
    footer: {
      rights: "© 2026 NomadBooking prototype.",
      note: "Prices, ratings, schedules and bookings on this page are sample data for demonstration.",
    },
  },

  ru: {
    nav: { explore: "Маршруты", tours: "Туры", process: "Как купить", orders: "Мои брони", info: "Советы", about: "О нас" },
    header: {
      home: "NomadBooking, главная",
      mainNav: "Основная навигация",
      language: "Язык",
      signIn: "Войти",
      signOut: "Выйти",
      book: "Забронировать",
      openMenu: "Открыть меню",
      closeMenu: "Закрыть меню",
      hi: (n) => `Здравствуйте, ${n}`,
    },
    hero: {
      eyebrow: "Кыргызстан · Вершины до 7439 м",
      title: "Откройте путь к дикому сердцу Кыргызстана.",
      sub: "Пересекайте горные перевалы, ночуйте в юрте у высокогорного озера и планируйте каждый этап поездки в одном месте.",
      scene: "Иллюстрация: заснеженные вершины Тянь-Шаня над озером и юрты на берегу",
      cta: "Смотреть туры",
    },
    search: {
      title: "Спланируйте маршрут",
      hint: "Автобусы, попутные такси, трансферы и рейсы между городами Кыргызстана.",
      from: "Откуда",
      to: "Куда",
      dates: "Даты",
      depart: "Отправление",
      ret: "Обратно (необязательно)",
      pax: "Пассажиры",
      swap: "Поменять пункты местами",
      less: "Убрать пассажира",
      more: "Добавить пассажира",
      submit: "Найти маршруты",
      errors: {
        same: "Пункт назначения должен отличаться от пункта отправления.",
        departRequired: "Выберите дату отправления.",
        departPast: "Дата отправления не может быть в прошлом.",
        returnBefore: "Дата возвращения не может быть раньше отправления.",
      },
      heading: "Доступные варианты",
      paxCount: (n) => `${n} ${ruPlural(n, ["пассажир", "пассажира", "пассажиров"])}`,
      oneWay: "В одну сторону",
      returnOn: (d) => `Обратно ${d}`,
      roadKm: (km) => `Около ${km} км по дороге`,
      duration: (h, m) => (m ? `${h} ч ${m} мин` : `${h} ч`),
      modes: {
        minibus: "Маршрутка",
        taxi: "Попутное такси",
        transfer: "Индивидуальный трансфер",
        flight: "Внутренний рейс",
      },
      notes: {
        minibus: "Отправление в 07:00, 09:30 и 13:00 с главного автовокзала",
        taxi: "Отправляется, когда заполнены все места, с 06:00",
        transfer: "От двери до двери, в удобное вам время",
        flight: "Из международного аэропорта «Манас»",
      },
      perPerson: "с человека",
      perVehicle: "за машину",
      total: (n) => `Итого за ${n}`,
      select: "Выбрать",
      selected: "Выбрано",
      sample: "Расписание и цены в прототипе условные. Места не бронируются.",
      chosen: (mode) => `«${mode}» добавлено в план поездки. Это симуляция, ничего не забронировано.`,
      som: "сом",
    },
    tours: {
      eyebrow: "Направления и туры",
      title: "Куда ведёт дорога",
      sub: "Озёра на высоте 3000 м, каменные постройки Шёлкового пути и арчовые ущелья в часе езды от столицы. Выберите тему, чтобы сузить список.",
      filterLabel: "Фильтр направлений",
      filters: { all: "Все", adventure: "Приключения", culture: "Культура", lakes: "Озёра", relaxation: "Отдых" },
      days: (n) => `${n} ${ruPlural(n, ["день", "дня", "дней"])}`,
      duration: "Длительность",
      season: "Лучший сезон",
      altitude: "Высота",
      from: "От",
      perPerson: "с человека",
      sample: "Примерная цена",
      bookNow: "Забронировать",
      count: (n) => `${n} ${ruPlural(n, ["направление", "направления", "направлений"])}`,
      rating: (r) => `Оценка ${r} из 5`,
      m: "м",
    },
    info: {
      eyebrow: "Полезная информация",
      title: "Перед поездкой",
      sub: "Краткие советы для первой поездки. Правила въезда и местные детали всегда уточняйте в официальных источниках.",
      visa: {
        title: "Визовые требования",
        body: "Граждане многих стран, включая государства ЕС, Великобританию, США, Канаду и Австралию, могут находиться в стране без визы до 60 дней. Гражданам многих других стран доступна электронная виза. Паспорт должен быть действителен не менее шести месяцев после въезда.",
        note: "Правила въезда меняются. Перед бронированием проверьте актуальные требования для вашего гражданства на официальном портале электронных виз или в посольстве Кыргызстана.",
      },
      money: {
        title: "Валюта и деньги",
        points: [
          "Национальная валюта — кыргызский сом (KGS).",
          "За пределами Бишкека, Оша и Каракола нужны наличные. Держите мелкие купюры для такси, рынков и гостевых домов.",
          "Меняйте деньги в банках или лицензированных обменных пунктах. Лучший курс дают за чистые новые доллары и евро.",
          "Карты принимают во многих городских отелях, ресторанах и супермаркетах. Банкоматы есть в городах, в горах их почти нет.",
          "Курс меняется ежедневно, поэтому перед обменом проверьте его в приложении своего банка.",
        ],
      },
      tips: {
        title: "Местные советы",
        points: [
          ["Высота", "Сон-Куль и Таш-Рабат находятся выше 3000 м. Сначала переночуйте ниже, пейте больше воды и не спешите."],
          ["Погода", "В горах погода меняется быстро. Берите тёплые слои и дождевик даже в июле."],
          ["Обычаи", "В юрте и в доме снимайте обувь. Не отказывайтесь от чая и хлеба, никогда не кладите хлеб вверх дном или на землю."],
          ["Одежда", "В мечетях и сёлах закрывайте плечи и колени."],
          ["Транспорт", "Маршрутки отправляются по мере заполнения. Цену на такси обговаривайте заранее или пользуйтесь приложениями такси в городах."],
        ],
      },
      emergency: {
        title: "Экстренные службы",
        items: [
          ["112", "Единая служба спасения"],
          ["101", "Пожарная служба"],
          ["102", "Полиция"],
          ["103", "Скорая помощь"],
        ],
        embassy: "Ваше посольство",
        embassyNote: "Сохраните номер посольства своей страны до поездки.",
        note: "Это номера, которые обычно указывают для Кыргызстана. Они приведены для справки и не проверены этим прототипом. По прибытии уточните их в отеле или посольстве.",
      },
    },
    about: {
      eyebrow: "О нас",
      title: "Путешествия вместе с местными хозяевами",
      body: "NomadBooking — прототип платформы, которая связывает путешественников с водителями, гидами и семьями из юрточных лагерей по всему Кыргызстану. Идея простая: понятные цены, честная информация и поездки, которые поддерживают местные сообщества.",
      points: [
        ["Местные хозяева", "Гиды, водители и гостевые дома из тех регионов, куда вы едете."],
        ["Понятные цены", "Вы видите полную оценку стоимости до подтверждения."],
        ["Ваш язык", "Переключайтесь между английским и русским в любой момент."],
      ],
    },
    booking: {
      title: "Бронирование поездки",
      close: "Закрыть",
      steps: ["Тур", "Контакты", "Оплата", "Бронь"],
      stepsLabel: "Этапы бронирования",
      program: "Программа",
      day: (n) => `День ${n}`,
      reviews: "Отзывы",
      reviewsCount: (n) => `${n} ${ruPlural(n, ["отзыв", "отзыва", "отзывов"])}`,
      sampleReviews: "Примеры отзывов",
      date: "Дата поездки",
      travelers: "Путешественники",
      travelersN: (n) => `${n} ${ruPlural(n, ["человек", "человека", "человек"])}`,
      less: "Убрать путешественника",
      more: "Добавить путешественника",
      seats: {
        title: "Наличие мест",
        group: (n) => `Группа до ${n} человек`,
        ok: (n) => `На эту дату осталось ${n} ${ruPlural(n, ["место", "места", "мест"])}.`,
        few: (n) => `Осталось всего ${n} ${ruPlural(n, ["место", "места", "мест"])} на эту дату.`,
        short: (n, need) => `Осталось ${n} ${ruPlural(n, ["место", "места", "мест"])}, а вам нужно ${need}.`,
        none: "На эту дату мест нет.",
        alts: "Ближайшие даты, где хватает мест:",
        noAlts: "В ближайшие два месяца нет дат с достаточным числом мест.",
        waitlist: "Встать в лист ожидания через менеджера",
      },
      name: "Имя и фамилия основного путешественника",
      email: "Электронная почта",
      phone: "Телефон",
      namePh: "например, Айда Бекова",
      emailPh: "name@example.com",
      phonePh: "+996 555 123 456",
      phoneHint: "Для SMS-уведомлений и звонка менеджера.",
      source: "Откуда вы о нас узнали?",
      sourcePh: "Выберите вариант",
      sources: { instagram: "Instagram", tiktok: "TikTok", google: "Google", friends: "Друзья или знакомые", other: "Другое" },
      sourceAuto: "Заполнено по рекламной ссылке, по которой вы пришли.",
      agree: "Я принимаю договор на туристические услуги (публичную оферту) и даю согласие на обработку персональных данных.",
      waitlistNote: "На выбранную дату не хватает мест. Оставьте контакты, и менеджер предложит ближайшие варианты.",
      method: "Способ оплаты",
      methods: {
        full: { title: "Полная оплата", body: "Оплатите всю сумму картой онлайн сейчас. Ваучер выдаётся сразу." },
        deposit: {
          title: "Предоплата 30%",
          body: (d) => `Внесите 30% сейчас, чтобы закрепить места, а остаток — до ${d}.`,
          off: "Недоступна, если до поездки 7 дней или меньше.",
        },
        manager: { title: "Через менеджера", body: "Сейчас ничего не платите. Менеджер позвонит в течение 30 минут и согласует условия оплаты." },
      },
      estimate: "Стоимость",
      sampleTag: "Условные цены",
      line: (price, n) => `${price} × ${n} ${ruPlural(n, ["человек", "человека", "человек"])}`,
      total: "Итого",
      sampleNote: "Цены приведены для примера и не отражают реальную стоимость туров.",
      dueNow: "К оплате сейчас",
      balance: "Остаток",
      balanceBy: (d) => `до ${d}`,
      hold: "Пока вы оплачиваете, места удерживаются 15 минут.",
      next: "Далее",
      back: "Назад",
      toPayment: (a) => `К оплате · ${a}`,
      sendRequest: "Отправить заявку",
      cancel: "Отмена",
      fix: "Проверьте отмеченные поля и попробуйте снова.",
      errors: {
        dateRequired: "Выберите дату поездки.",
        datePast: "Выберите сегодняшнюю или более позднюю дату.",
        seats: "На эту дату не хватает мест. Выберите другую дату или встаньте в лист ожидания.",
        nameRequired: "Укажите имя основного путешественника.",
        emailRequired: "Укажите почту для подтверждения.",
        emailInvalid: "Проверьте формат почты, например name@example.com.",
        phoneRequired: "Укажите телефон для SMS и звонка менеджера.",
        phoneInvalid: "Проверьте номер, например +996 555 123 456.",
        agree: "Чтобы продолжить, примите договор.",
      },
      paidTitle: "Бронирование подтверждено",
      paidBody: (name, email) => `Спасибо, ${name}. Подтверждение и документы отправлены на ${email} и по SMS.`,
      depositTitle: "Места закреплены предоплатой",
      depositBody: (name, amount, date) =>
        `Спасибо, ${name}. Доплатите остаток ${amount} до ${date} в разделе «Мои брони». Ваучер выдаётся после полной оплаты.`,
      managerTitle: "Заявка передана менеджеру",
      managerBody: (name) => `Спасибо, ${name}. Менеджер позвонит вам в течение 30 минут (9:00–21:00) и согласует условия оплаты.`,
      waitlistTitle: "Вы в листе ожидания",
      waitlistBody: (name) => `Спасибо, ${name}. Менеджер позвонит, как только освободятся места, или предложит другую дату.`,
      opFailTitle: "Организатор не смог подтвердить место",
      opFailBody: (amount, last4) =>
        `Платёж отменён автоматически. ${amount} вернутся на карту •••• ${last4} в течение 3–10 рабочих дней. Подробности отправлены на почту.`,
      otherDate: "Выбрать другую дату",
      ref: "Заказ",
      trip: "Поездка",
      when: "Дата",
      who: "Путешественники",
      methodLabel: "Оплата",
      status: "Статус",
      paid: "Оплачено",
      sim: "Этот прототип только имитирует бронирование и оплату. Деньги не списываются, места не бронируются.",
      done: "Готово",
      myBookings: "Открыть «Мои брони»",
    },
    pay: {
      title: "Оплата картой",
      amount: "Сумма к оплате",
      accepted: "Принимаем карты",
      brands: { visa: "Visa", mastercard: "Mastercard", elcart: "Элкарт" },
      number: "Номер карты",
      expiry: "Срок действия",
      expiryPh: "ММ/ГГ",
      cvc: "CVC / CVV",
      holder: "Имя держателя карты",
      holderPh: "AIDA BEKOVA",
      holdUntil: (time) => `Места удерживаются до ${time}.`,
      secure: "Данные карты передаются напрямую банку-эквайеру по защищённому соединению и не хранятся на сайте.",
      submit: (a) => `Оплатить ${a}`,
      back: "Назад",
      testTitle: "Тестовые карты для демонстрации",
      test: [
        ["4242 4242 4242 4242", "Visa, успешная оплата"],
        ["5555 5555 5555 4444", "Mastercard, успешная оплата"],
        ["9417 0000 0000 0008", "Элкарт, успешная оплата"],
        ["4000 0000 0000 0002", "Банк отклонил платёж"],
        ["4000 0000 0000 9995", "Недостаточно средств"],
        ["4000 0000 0000 0119", "Организатор не подтвердил место"],
      ],
      testNote: "Срок действия — любой в будущем, CVC — любые 3 цифры.",
      errors: {
        number: "Проверьте номер карты.",
        brand: "Принимаем карты Visa, Mastercard и Элкарт.",
        expiry: "Укажите срок действия в формате ММ/ГГ.",
        expired: "Срок действия карты истёк.",
        cvc: "Введите 3 цифры с обратной стороны карты.",
        holder: "Укажите имя так, как на карте.",
      },
      secureTitle: "Подтверждение 3-D Secure",
      secureBank: "Ваш банк",
      secureBody: (amount, last4) => `Подтвердите оплату ${amount} с карты •••• ${last4} кодом из SMS.`,
      secureDemo: (code) => `Демо-SMS от банка: код ${code}`,
      code: "Код из SMS",
      confirm: "Подтвердить",
      cancelPay: "Отменить оплату",
      codeErr: "Введите код из SMS.",
      processing: "Обрабатываем бронирование",
      steps: {
        payment: "Проверяем статус платежа в банке",
        order: "Обновляем статус заказа",
        operator: "Подтверждаем место у организатора тура",
        notify: "Отправляем email и SMS клиенту, Telegram менеджеру",
        docs: "Формируем чек, договор, ваучер и памятку",
      },
      opDeclined: "Организатор отказал: мест нет",
      failTitle: "Оплата не прошла",
      fail: {
        declined: "Банк отклонил платёж.",
        funds: "На карте недостаточно средств.",
        "3ds": "Подтверждение 3-D Secure не пройдено: неверный код.",
        cancelled: "Вы отменили оплату.",
      },
      failBody: (time) => `Деньги не списаны. Заказ сохранён со статусом «Ожидает оплаты», места удерживаются до ${time}.`,
      failBodyBalance: "Деньги не списаны. Остаток по-прежнему нужно оплатить.",
      retry: "Попробовать снова",
      otherMethod: "Выбрать другой способ",
      manager: "Попросить менеджера позвонить",
    },
    orders: {
      eyebrow: "Мои брони",
      title: "Ваши заказы",
      sub: "У каждого заказа виден текущий статус. Он меняется после каждой оплаты, подтверждения, отмены или возврата.",
      empty: "Бронирований пока нет. Выберите тур в каталоге, и он появится здесь.",
      browse: "Смотреть туры",
      statuses: {
        awaiting: "Ожидает оплаты",
        expired: "Бронь истекла",
        manager: "Заявка менеджеру",
        waitlist: "Лист ожидания",
        deposit: "Внесена предоплата",
        paid: "Оплачен полностью",
        cancelled: "Отменён",
        operatorRefund: "Отменён организатором",
      },
      methods: { full: "Полная оплата", deposit: "Предоплата 30%", manager: "Через менеджера" },
      total: "Итого",
      paid: "Оплачено",
      holdUntil: (time) => `Места удерживаются до ${time}. Оплатите до этого времени, иначе места вернутся в продажу.`,
      expiredNote: "15 минут истекли, места вернулись в продажу. Оформите бронь заново, чтобы выбрать дату.",
      balanceDue: (amount, date) => `Остаток ${amount} нужно оплатить до ${date}.`,
      managerNote: "Менеджер позвонит в течение 30 минут (9:00–21:00).",
      waitlistNote: "Менеджер позвонит, как только освободятся места.",
      refundNote: (amount, last4) => `Возврат ${amount} на карту •••• ${last4}, 3–10 рабочих дней.`,
      noRefund: "Возвращать нечего.",
      voucherLater: "Ваучер выдаётся после полной оплаты.",
      pay: "Оплатить",
      payBalance: "Доплатить остаток",
      cancel: "Отменить бронь",
      history: "История заказа",
      events: {
        created: "Заказ создан",
        held: "Места удержаны на 15 минут",
        payFailed: "Оплата не прошла, деньги не списаны",
        paid: "Оплата получена",
        depositPaid: "Предоплата получена",
        operatorConfirmed: "Организатор подтвердил место",
        operatorRejected: "Организатор отказал в брони",
        notified: "Отправлены email и SMS, менеджер уведомлён в Telegram",
        docs: "Документы сформированы",
        balancePaid: "Остаток оплачен",
        managerRequest: "Заявка отправлена менеджеру в Telegram",
        waitlist: "Добавлен в лист ожидания",
        cancelled: "Отменён клиентом",
        refund: "Возврат отправлен на карту",
      },
      payTitle: "Оплата брони",
      payBalanceTitle: "Доплата остатка",
      paidOk: "Оплата получена. Статус заказа обновлён, документы готовы.",
    },
    cancel: {
      title: "Отмена брони",
      daysLeft: (n) => `${n} ${ruPlural(n, ["день", "дня", "дней"])} до поездки`,
      policy: "Правила отмены",
      rules: [
        ["14 дней и больше", "полный возврат"],
        ["7–13 дней", "удерживается 50% стоимости"],
        ["меньше 7 дней", "без возврата"],
      ],
      paid: "Оплачено",
      penalty: "Удерживается",
      refund: "К возврату",
      toCard: (last4) => `Деньги вернутся на карту •••• ${last4} в течение 3–10 рабочих дней.`,
      nothingPaid: "По этому заказу ничего не оплачено, отмена бесплатна.",
      confirm: "Отменить бронь",
      keep: "Оставить бронь",
    },
    docs: {
      title: "Документы",
      names: { receipt: "Чек об оплате", contract: "Договор", voucher: "Ваучер", info: "Памятка о поездке" },
      files: { receipt: "chek", contract: "dogovor", voucher: "vaucher", info: "pamyatka" },
      view: "Открыть",
      hide: "Скрыть",
      download: "Скачать",
      build: {
        receipt: (c) => [
          "NOMADBOOKING · ЧЕК ОБ ОПЛАТЕ",
          `Заказ: ${c.ref}`,
          `Дата выдачи: ${c.issued}`,
          "",
          `Услуга: тур «${c.tour}», ${c.days}`,
          `Дата поездки: ${c.date}`,
          `Путешественников: ${c.travelers}`,
          `Клиент: ${c.name}`,
          "",
          `Карта: ${c.card}`,
          `Оплачено: ${c.paid} из ${c.total}`,
          c.balanceLeft ? `Остаток: ${c.balance} до ${c.balanceDate}` : "Оплачено полностью",
          "",
          "Демонстрационный документ. Реальная оплата не проводилась.",
        ],
        contract: (c) => [
          "ДОГОВОР НА ТУРИСТИЧЕСКИЕ УСЛУГИ (АКЦЕПТ ПУБЛИЧНОЙ ОФЕРТЫ)",
          `№ ${c.ref} от ${c.created}`,
          "",
          "Организатор: NomadBooking (демо) от имени местного туроператора.",
          `Клиент: ${c.name}, ${c.email}, ${c.phone}`,
          "",
          `1. Предмет: тур «${c.tour}» (${c.region}), ${c.days}, начало ${c.date}, путешественников: ${c.travelers}.`,
          `2. Стоимость: ${c.total}. Оплата: ${c.method}.`,
          c.deposit
            ? `3. Предоплата 30% закрепляет места. Остаток оплачивается до ${c.balanceDate}.`
            : "3. Стоимость оплачивается полностью при бронировании.",
          "4. Отмена клиентом: за 14 и более дней до поездки — полный возврат; за 7–13 дней — удерживается 50% стоимости; менее чем за 7 дней — без возврата.",
          "5. Если организатор не может провести тур, клиенту возвращается вся сумма.",
          "6. Возврат производится на карту, с которой была оплата, в течение 3–10 рабочих дней.",
          "",
          "Демонстрационный документ, юридической силы не имеет.",
        ],
        voucher: (c) => [
          "ТУРИСТИЧЕСКИЙ ВАУЧЕР",
          `№ ${c.ref}`,
          "",
          `Тур: ${c.tour}`,
          `Регион: ${c.region}`,
          `Начало: ${c.date} · ${c.days}`,
          `Путешественников: ${c.travelers} · основной: ${c.name}`,
          "Статус: оплачен полностью",
          "",
          "Покажите ваучер гиду в распечатанном виде или на телефоне.",
          "Гид подтвердит место и время сбора за день до поездки.",
          "",
          "Демонстрационный документ.",
        ],
        info: (c) => [
          `ПАМЯТКА О ПОЕЗДКЕ · ${c.tour}`,
          "",
          `Регион: ${c.region}`,
          `Высота: ${c.altitude} м · лучший сезон: ${c.season}`,
          "",
          "Программа:",
          ...c.program.map((p, i) => `День ${i + 1}. ${p}`),
          "",
          "Взять с собой: паспорт, тёплые вещи и дождевик, удобную обувь, защиту от солнца, наличные в сомах.",
          "Экстренный номер в Кыргызстане: 112.",
          "Гид позвонит вам за день до поездки.",
        ],
      },
    },
    process: {
      eyebrow: "Как проходит покупка",
      title: "От рекламы до подтверждённой брони",
      sub: "Весь путь клиента на NomadBooking: что делает клиент, как отвечает сайт и что получается на каждом этапе.",
      actorsTitle: "Участники процесса",
      actors: [
        ["Клиент", "Находит тур, бронирует, оплачивает, получает документы, может отменить заказ."],
        ["Сайт", "Показывает туры, проверяет места, принимает заказ, ведёт статусы, выдаёт документы."],
        ["Менеджер", "Получает каждый новый заказ в Telegram, звонит клиентам, выбравшим оплату через менеджера или лист ожидания."],
        ["Банк (платёжный шлюз)", "Принимает Visa, Mastercard и Элкарт, проводит 3-D Secure, подтверждает платежи и делает возвраты."],
        ["Организатор тура", "Распоряжается местами на каждую дату и подтверждает каждую оплаченную бронь."],
      ],
      goalsTitle: "Цели и как мы их измеряем",
      goalsCols: { goal: "Цель", measure: "Как измеряем", target: "Цель" },
      goals: [
        ["Реклама приводит заинтересованных", "Доля посетителей из рекламы, открывших бронирование тура", "30%"],
        ["Посетители доходят до заказа", "Созданных заказов на 100 посещений", "5"],
        ["Платежи проходят", "Доля успешных оплат картой с первой попытки", "90%"],
        ["Менеджеры отвечают быстро", "Время от заявки до звонка менеджера", "≤ 30 мин"],
        ["Документы приходят сразу", "Оплаченные заказы с автоматически выданными документами", "100%"],
      ],
      journeyTitle: "Путь клиента",
      cols: { step: "Этап", client: "Клиент", site: "Сайт", result: "Результат" },
      steps: [
        [
          "Видит рекламу",
          "Замечает рекламу тура в Instagram, TikTok, Google или на другом ресурсе и нажимает на неё.",
          "В рекламной ссылке есть метка utm_source. Сайт считывает её и сохраняет в будущем заказе.",
          "Клиент на сайте, рекламный канал известен.",
        ],
        [
          "Переходит на сайт",
          "Попадает на главную страницу на русском или английском.",
          "Показывает планировщик маршрута и каталог туров, запоминает язык.",
          "Клиент видит предложение.",
        ],
        [
          "Смотрит каталог",
          "Изучает фотографии, программу по дням, цену и отзывы, фильтрует по темам.",
          "Показывает карточки туров с оценкой и ценой. В окне бронирования — программа и отзывы.",
          "Тур выбран.",
        ],
        [
          "Выбирает поездку",
          "Выбирает дату и количество участников.",
          "Сразу пересчитывает стоимость: цена × участники.",
          "Черновик брони с итоговой суммой.",
        ],
        [
          "Проверяет места",
          "Видит, сколько мест осталось на дату.",
          "Проверяет места организатора на эту дату. Если мест мало — предлагает ближайшие даты или лист ожидания.",
          "Места есть, либо выбрана другая дата или лист ожидания.",
        ],
        [
          "Оформляет заказ",
          "Вводит имя, почту и телефон, указывает, откуда узнал о нас, принимает договор.",
          "Проверяет каждое поле и создаёт заказ с уникальным номером.",
          "Создан заказ NB-XXXXXX.",
        ],
        [
          "Выбирает способ оплаты",
          "Полная оплата, предоплата 30% или оплата через менеджера.",
          "Показывает сумму к оплате сейчас и срок доплаты, удерживает места 15 минут.",
          "Статус «Ожидает оплаты» или «Заявка менеджеру».",
        ],
        [
          "Оплачивает",
          "Вводит данные карты и подтверждает SMS-кодом 3-D Secure.",
          "Передаёт платёж в банк и ждёт ответа.",
          "Статус «Оплачен полностью» или «Внесена предоплата», либо ошибка с повтором.",
        ],
        [
          "Получает подтверждение",
          "Получает email и SMS с документами, видит заказ в «Моих бронях».",
          "Подтверждает место у организатора, выдаёт чек, договор, ваучер и памятку.",
          "Бронь подтверждена.",
        ],
      ],
      methodsTitle: "Способы оплаты",
      methods: [
        ["Полная оплата", "Клиент оплачивает 100% стоимости тура картой онлайн.", "Ваучер выдаётся сразу после оплаты."],
        [
          "Предоплата",
          "Клиент вносит 30%, чтобы закрепить места. Остаток оплачивается онлайн в «Моих бронях» не позднее чем за 7 дней до поездки.",
          "Только если до поездки больше 7 дней. Ваучер — после полной оплаты.",
        ],
        [
          "Через менеджера",
          "Клиент оставляет заявку без оплаты. Менеджер звонит в течение 30 минут (9:00–21:00), согласует условия (банковский перевод, наличные в офисе, групповая скидка) и присылает ссылку на оплату.",
          "Места подтверждаются после оплаты.",
        ],
      ],
      cardTitle: "Оплата банковской картой",
      cardPoints: [
        [
          "Можно ли платить картой на сайте?",
          "Да. Форма карты открывается на платёжной странице банка-эквайера (платёжного шлюза). Сайт не видит и не хранит полный номер карты, шлюз сертифицирован по PCI DSS.",
        ],
        [
          "Платёжные системы",
          "Visa, Mastercard и Элкарт — национальная платёжная система Кыргызстана. Цены указаны в долларах США, с карты списывается сумма в сомах по курсу банка на день оплаты.",
        ],
        [
          "Как подтверждается успешная оплата",
          "Клиент подтверждает платёж одноразовым кодом 3-D Secure от своего банка. Банк отправляет результат на сервер сайта (callback). Сайт сверяет номер заказа, сумму и подпись и только после этого отмечает заказ оплаченным.",
        ],
      ],
      casesTitle: "Если что-то пошло не так",
      cases: [
        [
          "Ошибка платежа",
          "Банк отклонил, не хватает средств или неверный код 3-D Secure. Деньги не списываются. Сайт показывает причину, оставляет заказ «Ожидает оплаты» с удержанием мест на 15 минут и предлагает повторить, сменить карту или способ оплаты, или вызвать менеджера.",
        ],
        [
          "Брошенная оплата",
          "Если клиент закрыл страницу, заказ ждёт в «Моих бронях». Через 15 минут удержание снимается, и места возвращаются в продажу.",
        ],
        [
          "Отмена заказа",
          "Клиент отменяет бронь в «Моих бронях». Сайт считает возврат по правилам: за 14+ дней — полный возврат; за 7–13 дней — удерживается 50%; меньше 7 дней — без возврата.",
        ],
        [
          "Возврат средств",
          "Деньги возвращаются на ту же карту через платёжный шлюз в течение 3–10 рабочих дней. Если организатор не подтвердил место, вся сумма возвращается автоматически.",
        ],
      ],
      confirmTitle: "После оплаты система",
      confirm: [
        ["Проверяет статус платежа", "Ждёт callback от банка и сверяет сумму."],
        ["Обновляет статус заказа", "«Оплачен полностью» или «Внесена предоплата», с отметкой времени в истории."],
        ["Подтверждает место", "Передаёт бронь организатору тура и ждёт подтверждения."],
        ["Уведомляет клиента", "Email и SMS с номером заказа и следующими шагами; менеджер получает заказ в Telegram."],
        ["Выдаёт документы", "Чек, договор, ваучер и памятку — также в «Моих бронях»."],
      ],
      flowTitle: "Блок-схема процесса",
      flowSub: "Действия клиента и системы, включая альтернативные сценарии: нет мест, неудачная оплата, отказ организатора, отмена и возврат.",
      flowScroll: "Прокрутите в сторону, чтобы увидеть всю схему.",
      flowLabel: "Блок-схема покупки тура через сайт",
      legend: {
        client: "Действие клиента",
        system: "Сайт / система",
        decision: "Проверка или выбор",
        alt: "Альтернативный сценарий",
        end: "Успешный результат",
        stop: "Заказ закрыт",
      },
      flow: {
        start: ["Клиент видит рекламу", "Instagram · TikTok · Google"],
        visit: ["Переходит на сайт,", "источник (UTM) сохраняется"],
        browse: ["Смотрит каталог: фото,", "программу, цену, отзывы"],
        choose: ["Выбирает тур, дату", "и число участников"],
        seats: ["Есть свободные", "места?"],
        noSeats: ["Ближайшие даты с местами", "или лист ожидания"],
        contacts: ["Вводит контакты,", "принимает договор"],
        method: ["Способ", "оплаты?"],
        manager: ["Заявка менеджеру: звонок", "в течение 30 минут,", "согласование оплаты"],
        card: ["Оплата картой: Visa / Mastercard / Элкарт", "3-D Secure · места держатся 15 мин"],
        paid: ["Оплата", "прошла?"],
        payFail: ["Ошибка, деньги не списаны;", "заказ «Ожидает оплаты»"],
        status: ["Статус заказа обновлён:", "«Оплачен» / «Предоплата»"],
        operator: ["Организатор", "подтвердил место?"],
        opFail: ["Автоматический возврат на карту,", "предложение других дат"],
        opEnd: ["Заказ отменён,", "возврат 3–10 дней"],
        notify: ["Email и SMS клиенту,", "Telegram менеджеру"],
        docs: ["Документы: чек, договор,", "ваучер, памятка"],
        done: ["Бронь подтверждена", "(предоплата: остаток за 7 дней)"],
        cancel: ["Клиент", "отменяет?"],
        refund: ["Возврат по правилам: 14+ дн. 100%,", "7–13 дн. 50%, меньше 7 дн. 0%"],
        refundEnd: ["Статус «Отменён»,", "возврат на ту же карту"],
        trip: ["Поездка состоялась"],
      },
      edges: {
        yes: "да",
        no: "нет",
        other: "другая дата",
        waitlist: "ожидание",
        manager: "менеджер",
        fullDeposit: "полная / 30%",
        link: "ссылка на оплату",
        retry: "повтор",
        later: "до поездки",
      },
    },
    signin: {
      title: "Вход",
      body: "Это демо-аккаунт. Пароль не нужен, данные не покидают эту страницу.",
      name: "Ваше имя",
      email: "Электронная почта (необязательно)",
      submit: "Продолжить",
      cancel: "Отмена",
      errName: "Введите имя, чтобы продолжить.",
    },
    toasts: {
      paid: (ref) => `Бронь ${ref} подтверждена. Документы отправлены на почту (симуляция).`,
      deposit: (ref) => `Предоплата по ${ref} получена. Места закреплены (симуляция).`,
      manager: (ref) => `Заявка ${ref} отправлена. Менеджер вам позвонит (симуляция).`,
      waitlist: (ref) => `Заявка ${ref} в листе ожидания (симуляция).`,
      awaiting: (ref) => `Заказ ${ref} ожидает оплаты. Места удерживаются 15 минут.`,
      cancelled: (ref) => `Бронь ${ref} отменена.`,
      operatorRefund: (ref) => `Заказ ${ref} отменён организатором. Возврат уже в пути.`,
    },
    dismiss: "Закрыть",
    footer: {
      rights: "© 2026 Прототип NomadBooking.",
      note: "Цены, оценки, расписания и бронирования на этой странице — демонстрационные данные.",
    },
  },
};

/* ------------------------------------------------------------------ */
/* Sample data                                                         */
/* ------------------------------------------------------------------ */

const CITIES = [
  { id: "bishkek", en: "Bishkek", ru: "Бишкек", lat: 42.87, lon: 74.59 },
  { id: "osh", en: "Osh", ru: "Ош", lat: 40.51, lon: 72.8 },
  { id: "karakol", en: "Karakol", ru: "Каракол", lat: 42.49, lon: 78.39 },
  { id: "cholpon-ata", en: "Cholpon-Ata", ru: "Чолпон-Ата", lat: 42.65, lon: 77.08 },
  { id: "balykchy", en: "Balykchy", ru: "Балыкчы", lat: 42.46, lon: 76.19 },
  { id: "kochkor", en: "Kochkor", ru: "Кочкор", lat: 42.21, lon: 75.75 },
  { id: "naryn", en: "Naryn", ru: "Нарын", lat: 41.43, lon: 76.0 },
  { id: "jalal-abad", en: "Jalal-Abad", ru: "Джалал-Абад", lat: 40.93, lon: 73.0 },
  { id: "talas", en: "Talas", ru: "Талас", lat: 42.52, lon: 72.24 },
];

// Approximate road distances for common pairs; others are estimated from coordinates.
const ROAD_KM = {
  "bishkek|osh": 610,
  "bishkek|karakol": 400,
  "bishkek|cholpon-ata": 250,
  "bishkek|balykchy": 180,
  "bishkek|kochkor": 200,
  "bishkek|naryn": 320,
  "bishkek|jalal-abad": 560,
  "bishkek|talas": 300,
  "osh|jalal-abad": 100,
  "karakol|cholpon-ata": 150,
  "balykchy|cholpon-ata": 75,
  "balykchy|karakol": 215,
  "kochkor|naryn": 120,
};

function cityName(id, lang) {
  const c = CITIES.find((x) => x.id === id);
  return c ? c[lang] : id;
}

function roadKm(a, b) {
  const known = ROAD_KM[`${a}|${b}`] || ROAD_KM[`${b}|${a}`];
  if (known) return known;
  const A = CITIES.find((c) => c.id === a);
  const B = CITIES.find((c) => c.id === b);
  const rad = Math.PI / 180;
  const dLat = (B.lat - A.lat) * rad;
  const dLon = (B.lon - A.lon) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(A.lat * rad) * Math.cos(B.lat * rad) * Math.sin(dLon / 2) ** 2;
  const straight = 2 * 6371 * Math.asin(Math.sqrt(h));
  return Math.round((straight * 1.45) / 10) * 10;
}

function buildRoutes(from, to) {
  const km = roadKm(from, to);
  const hours = km / 55;
  const round = (n, step) => Math.round(n / step) * step;
  const routes = [
    { id: "minibus", icon: Bus, hours: hours * 1.15, price: round(km * 2.2, 50), per: "person" },
    { id: "taxi", icon: Car, hours: hours * 0.95, price: round(km * 3.6, 50), per: "person" },
    { id: "transfer", icon: Car, hours: hours * 0.9, price: round(km * 14 + 1500, 100), per: "vehicle" },
  ];
  const pair = [from, to].sort().join("|");
  if (pair === "bishkek|osh") {
    routes.unshift({ id: "flight", icon: Plane, hours: 1, price: 4800, per: "person" });
  }
  return { km, routes };
}

// Day-by-day program, group size and sample reviews for each tour.
const TOUR_DETAILS = {
  "issyk-kul": {
    capacity: 16,
    reviewCount: 128,
    program: {
      en: [
        "Bishkek to Cholpon-Ata through the Boom gorge, check-in, evening on the beach.",
        "Petroglyph museum and the Rukh Ordo cultural center, sunset boat trip.",
        "Free day: beach, or a trip to the Grigoriev gorge.",
        "Morning swim and return to Bishkek.",
      ],
      ru: [
        "Бишкек — Чолпон-Ата через Боомское ущелье, заселение, вечер на пляже.",
        "Музей петроглифов и культурный центр «Рух Ордо», прогулка на катере на закате.",
        "Свободный день: пляж или поездка в Григорьевское ущелье.",
        "Утреннее купание и возвращение в Бишкек.",
      ],
    },
    reviews: [
      {
        stars: 5,
        name: { en: "Marta, Germany", ru: "Марта, Германия" },
        text: { en: "Warm water, snowy peaks and a boat at sunset. The perfect first trip.", ru: "Тёплая вода, снежные вершины и катер на закате. Идеальная первая поездка." },
      },
      {
        stars: 5,
        name: { en: "Azamat, Almaty", ru: "Азамат, Алматы" },
        text: { en: "Everything was on time and the hotel was right on the shore.", ru: "Всё по времени, гостиница прямо на берегу." },
      },
    ],
  },
  "ala-archa": {
    capacity: 12,
    reviewCount: 214,
    program: {
      en: ["Departure from Bishkek at 08:00, hike to the Ak-Sai waterfall (5–6 hours), picnic, back by 19:00."],
      ru: ["Выезд из Бишкека в 08:00, поход к водопаду Ак-Сай (5–6 часов), пикник, возвращение к 19:00."],
    },
    reviews: [
      {
        stars: 5,
        name: { en: "Tom, UK", ru: "Том, Великобритания" },
        text: { en: "A real mountain day only an hour from the city. The guide set a good pace.", ru: "Настоящий горный день в часе от города. Гид держал удобный темп." },
      },
      {
        stars: 4,
        name: { en: "Dinara, Bishkek", ru: "Динара, Бишкек" },
        text: { en: "Steep in places, but the waterfall is worth it.", ru: "Местами круто, но водопад того стоит." },
      },
    ],
  },
  "son-kul": {
    capacity: 10,
    reviewCount: 96,
    program: {
      en: [
        "Bishkek to Kochkor (felt workshop), then over the Kalmak-Ashuu pass to the yurt camp.",
        "Horse ride along the shore, visit to herders, kumys tasting.",
        "Sunrise over the lake, return to Bishkek via Kochkor.",
      ],
      ru: [
        "Бишкек — Кочкор (мастерская войлока), затем через перевал Калмак-Ашуу в юрточный лагерь.",
        "Конная прогулка вдоль берега, в гостях у чабанов, дегустация кымыза.",
        "Рассвет над озером, возвращение в Бишкек через Кочкор.",
      ],
    },
    reviews: [
      {
        stars: 5,
        name: { en: "Lea, France", ru: "Леа, Франция" },
        text: { en: "The stars at night were unreal. The yurt was warm and the hosts were lovely.", ru: "Звёзды ночью нереальные. В юрте тепло, хозяева чудесные." },
      },
      {
        stars: 5,
        name: { en: "Sergey, Moscow", ru: "Сергей, Москва" },
        text: { en: "Three days felt like a week away from everything.", ru: "Три дня, а ощущение, будто неделю был вдали от всего." },
      },
    ],
  },
  "tash-rabat": {
    capacity: 8,
    reviewCount: 57,
    program: {
      en: [
        "Bishkek to Naryn and on to Tash Rabat, night in a yurt camp.",
        "Tour of the caravanserai, hike to the ridge viewpoint, return to Bishkek.",
      ],
      ru: [
        "Бишкек — Нарын — Таш-Рабат, ночёвка в юрточном лагере.",
        "Осмотр караван-сарая, подъём на смотровую точку хребта, возвращение в Бишкек.",
      ],
    },
    reviews: [
      {
        stars: 5,
        name: { en: "Kenji, Japan", ru: "Кэндзи, Япония" },
        text: { en: "A quiet valley and a building with 500 years of stories.", ru: "Тихая долина и здание с 500-летней историей." },
      },
      {
        stars: 4,
        name: { en: "Aigerim, Bishkek", ru: "Айгерим, Бишкек" },
        text: { en: "Long drive, so take snacks. The place itself is magical.", ru: "Дорога долгая, берите перекус. Само место волшебное." },
      },
    ],
  },
  "altyn-arashan": {
    capacity: 10,
    reviewCount: 83,
    program: {
      en: [
        "Karakol to Ak-Suu village, 14 km hike up the valley, night in a guesthouse.",
        "Hot springs and a walk toward the Palatka Peak viewpoint.",
        "Descent and return to Karakol.",
      ],
      ru: [
        "Каракол — село Ак-Суу, 14 км подъёма по долине, ночёвка в гостевом доме.",
        "Горячие источники и прогулка к смотровой точке пика Палатка.",
        "Спуск и возвращение в Каракол.",
      ],
    },
    reviews: [
      {
        stars: 5,
        name: { en: "Anna, Poland", ru: "Анна, Польша" },
        text: { en: "Hot pools after a long climb, under the stars. Unforgettable.", ru: "Горячие источники после долгого подъёма, под звёздами. Незабываемо." },
      },
      {
        stars: 5,
        name: { en: "Bakyt, Osh", ru: "Бакыт, Ош" },
        text: { en: "The 4×4 option is great if you don’t want to hike up.", ru: "Вариант на внедорожнике отличный, если не хочется идти пешком." },
      },
    ],
  },
  skazka: {
    capacity: 14,
    reviewCount: 141,
    program: {
      en: ["Afternoon walk through the canyon, lunch by the lake, swim at Tosor beach, return to the hotel."],
      ru: ["Прогулка по каньону после обеда, обед у озера, купание на пляже Тосор, возвращение в отель."],
    },
    reviews: [
      {
        stars: 5,
        name: { en: "Elena, Kazan", ru: "Елена, Казань" },
        text: { en: "The red rocks at sunset look painted.", ru: "Красные скалы на закате будто нарисованы." },
      },
      {
        stars: 4,
        name: { en: "Mike, USA", ru: "Майк, США" },
        text: { en: "Short and easy, great with kids.", ru: "Коротко и легко, отлично подходит для детей." },
      },
    ],
  },
  "sulaiman-too": {
    capacity: 15,
    reviewCount: 172,
    program: {
      en: ["Climb to Babur’s House at the top, visit the cave museum, then lunch and a walk through the Osh bazaar."],
      ru: ["Подъём к Домику Бабура на вершине, пещерный музей, затем обед и прогулка по Ошскому базару."],
    },
    reviews: [
      {
        stars: 5,
        name: { en: "Rustam, Tashkent", ru: "Рустам, Ташкент" },
        text: { en: "The guide knew every legend about the mountain.", ru: "Гид знал все легенды о горе." },
      },
      {
        stars: 4,
        name: { en: "Sophie, Netherlands", ru: "Софи, Нидерланды" },
        text: { en: "Go early, it gets hot. The view over Osh is great.", ru: "Идите рано, днём жарко. Вид на Ош прекрасный." },
      },
    ],
  },
  karakol: {
    capacity: 8,
    reviewCount: 64,
    program: {
      en: [
        "Arrival in Karakol: Dungan mosque, Holy Trinity Cathedral, ashlyan-fu for lunch.",
        "Trek up the Karakol valley to the Sirota camp.",
        "Over the Ala-Kul pass (3,860 m) to the turquoise lake.",
        "Descent to the Altyn-Arashan hot springs.",
        "Down to Ak-Suu village and back to Karakol.",
      ],
      ru: [
        "Прибытие в Каракол: дунганская мечеть, Свято-Троицкий собор, ашлян-фу на обед.",
        "Поход по Каракольскому ущелью до лагеря Сирота.",
        "Через перевал Ала-Куль (3860 м) к бирюзовому озеру.",
        "Спуск к горячим источникам Алтын-Арашан.",
        "Спуск в село Ак-Суу и возвращение в Каракол.",
      ],
    },
    reviews: [
      {
        stars: 5,
        name: { en: "Jonas, Sweden", ru: "Йонас, Швеция" },
        text: { en: "The hardest and best trek of my life. The lake color is real.", ru: "Самый тяжёлый и самый лучший поход в моей жизни. Цвет озера настоящий." },
      },
      {
        stars: 5,
        name: { en: "Aliya, Bishkek", ru: "Алия, Бишкек" },
        text: { en: "Porters and the cook made five days in the mountains easy.", ru: "Носильщики и повар сделали пять дней в горах лёгкими." },
      },
    ],
  },
};

const CATEGORIES = ["all", "adventure", "culture", "lakes", "relaxation"];

const DESTINATIONS = [
  {
    id: "issyk-kul",
    scene: "issyk",
    cats: ["lakes", "relaxation"],
    days: 4,
    altitude: 1607,
    price: 240,
    rating: 4.9,
    name: { en: "Issyk-Kul Lake", ru: "Озеро Иссык-Куль" },
    region: { en: "Cholpon-Ata, Issyk-Kul Region", ru: "Чолпон-Ата, Иссык-Кульская область" },
    season: { en: "Jun – Sep", ru: "июнь – сентябрь" },
    summary: {
      en: "A vast alpine lake that never freezes, ringed by the snowy Tian Shan. Swim from sandy beaches, cruise at sunset and visit the Cholpon-Ata petroglyphs.",
      ru: "Огромное высокогорное озеро, которое не замерзает зимой, в кольце снежных хребтов Тянь-Шаня. Пляжи, прогулки на катере на закате и петроглифы Чолпон-Аты.",
    },
  },
  {
    id: "ala-archa",
    scene: "alaarcha",
    cats: ["adventure"],
    days: 1,
    altitude: 2150,
    price: 45,
    rating: 4.8,
    name: { en: "Ala-Archa National Park", ru: "Национальный парк Ала-Арча" },
    region: { en: "Chuy Region, 40 km from Bishkek", ru: "Чуйская область, 40 км от Бишкека" },
    season: { en: "May – Oct", ru: "май – октябрь" },
    summary: {
      en: "A granite gorge of juniper forest, glaciers and waterfalls just south of the capital. Ideal for a day hike to the Ak-Sai waterfall.",
      ru: "Гранитное ущелье с арчовыми лесами, ледниками и водопадами к югу от столицы. Отличный выбор для однодневного похода к водопаду Ак-Сай.",
    },
  },
  {
    id: "son-kul",
    scene: "sonkul",
    cats: ["lakes", "culture"],
    days: 3,
    altitude: 3016,
    price: 190,
    rating: 4.9,
    name: { en: "Son-Kul Lake", ru: "Озеро Сон-Куль" },
    region: { en: "Naryn Region", ru: "Нарынская область" },
    season: { en: "Jun – Aug", ru: "июнь – август" },
    summary: {
      en: "A high pasture lake where herders spend the summer with their horses. Sleep in a yurt camp, ride at dawn and watch a clear night sky.",
      ru: "Высокогорное озеро среди летних пастбищ, где чабаны пасут табуны лошадей. Ночёвка в юрточном лагере, конные прогулки на рассвете и чистое звёздное небо.",
    },
  },
  {
    id: "tash-rabat",
    scene: "tashrabat",
    cats: ["culture"],
    days: 2,
    altitude: 3200,
    price: 160,
    rating: 4.7,
    name: { en: "Tash Rabat Caravanserai", ru: "Караван-сарай Таш-Рабат" },
    region: { en: "At-Bashy, Naryn Region", ru: "Ат-Башы, Нарынская область" },
    season: { en: "Jun – Sep", ru: "июнь – сентябрь" },
    summary: {
      en: "A 15th-century stone caravanserai in a quiet valley on the old Silk Road, near the Chinese border. Stay in nearby yurts and hike the ridge above.",
      ru: "Каменный караван-сарай XV века в тихой долине на древнем Шёлковом пути, недалеко от границы с Китаем. Ночёвка в юртах рядом и поход по хребту над долиной.",
    },
  },
  {
    id: "altyn-arashan",
    scene: "altyn",
    cats: ["relaxation", "adventure"],
    days: 3,
    altitude: 2600,
    price: 210,
    rating: 4.8,
    name: { en: "Altyn-Arashan Hot Springs", ru: "Источники Алтын-Арашан" },
    region: { en: "Near Karakol, Issyk-Kul Region", ru: "Под Караколом, Иссык-Кульская область" },
    season: { en: "Jun – Sep", ru: "июнь – сентябрь" },
    summary: {
      en: "Hike or ride a 4×4 up a pine valley to natural hot pools beneath Palatka Peak. Soak after the climb and stay in a mountain guesthouse.",
      ru: "Пеший подъём или поездка на внедорожнике по хвойной долине к горячим источникам под пиком Палатка. Купание после подъёма и ночёвка в горном гостевом доме.",
    },
  },
  {
    id: "skazka",
    scene: "skazka",
    cats: ["adventure"],
    days: 1,
    altitude: 1760,
    price: 55,
    rating: 4.6,
    name: { en: "Skazka Canyon", ru: "Каньон Сказка" },
    region: { en: "South shore of Issyk-Kul", ru: "Южный берег Иссык-Куля" },
    season: { en: "May – Oct", ru: "май – октябрь" },
    summary: {
      en: "Wind-carved red sandstone ridges a few minutes from the lake. Walk the trails in the late afternoon when the rock glows, then swim at Tosor beach.",
      ru: "Выветренные гряды красного песчаника в нескольких минутах от озера. Прогулка по тропам ближе к вечеру, когда скалы светятся, и купание на пляже Тосор.",
    },
  },
  {
    id: "sulaiman-too",
    scene: "osh",
    cats: ["culture"],
    days: 1,
    altitude: 1175,
    price: 35,
    rating: 4.7,
    name: { en: "Sulaiman-Too Mountain", ru: "Гора Сулайман-Тоо" },
    region: { en: "Osh", ru: "Ош" },
    season: { en: "Apr – Jun, Sep – Oct", ru: "апрель – июнь, сентябрь – октябрь" },
    summary: {
      en: "A UNESCO World Heritage mountain rising above Osh, one of the oldest cities in Central Asia. Climb to the shrine at the top, then explore the bazaar below.",
      ru: "Гора над Ошем, одним из древнейших городов Центральной Азии, объект всемирного наследия ЮНЕСКО. Подъём к святилищу на вершине и прогулка по базару у подножия.",
    },
  },
  {
    id: "karakol",
    scene: "karakol",
    cats: ["adventure", "culture", "lakes"],
    days: 5,
    altitude: 1770,
    price: 320,
    rating: 4.9,
    name: { en: "Karakol & Ala-Kul Trek", ru: "Каракол и поход к Ала-Кулю" },
    region: { en: "Issyk-Kul Region", ru: "Иссык-Кульская область" },
    season: { en: "Jul – Sep", ru: "июль – сентябрь" },
    summary: {
      en: "Start in a frontier town known for its wooden Dungan mosque and ashlyan-fu noodles, then trek to the turquoise Ala-Kul lake at 3,532 m.",
      ru: "Город с деревянной дунганской мечетью и знаменитым ашлян-фу. Отсюда начинается поход к бирюзовому озеру Ала-Куль на высоте 3532 м.",
    },
  },
].map((d) => ({ ...d, ...TOUR_DETAILS[d.id] }));

/* ------------------------------------------------------------------ */
/* Illustrated landscapes (render offline, no external images)         */
/* ------------------------------------------------------------------ */

function rng(seed) {
  let s = seed * 9973 + 1;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function ridgePath(seed, w, h, base, amp, rough) {
  const r = rng(seed);
  let pts = [
    [0, base - amp * 0.5 * r()],
    [w, base - amp * 0.5 * r()],
  ];
  let d = amp * 1.6;
  for (let i = 0; i < 8; i++) {
    const next = [pts[0]];
    for (let j = 1; j < pts.length; j++) {
      const [x0, y0] = pts[j - 1];
      const [x1, y1] = pts[j];
      next.push([(x0 + x1) / 2, (y0 + y1) / 2 + (r() - 0.5) * d]);
      next.push(pts[j]);
    }
    pts = next;
    d *= rough;
  }
  return `M0 ${h} ` + pts.map(([x, y]) => `L${x.toFixed(1)} ${Math.min(y, h).toFixed(1)}`).join(" ") + ` L${w} ${h} Z`;
}

const SCENES = {
  hero: {
    sky: ["#0b3a5c", "#4f8fbb", "#f1d7a1"],
    sun: { x: 0.7, y: 0.42, r: 0.05, c: "#fde68a" },
    layers: [
      { seed: 4, base: 0.56, amp: 0.36, c: "#a9c3d8", snow: 0.38, rough: 0.58 },
      { seed: 17, base: 0.64, amp: 0.22, c: "#5f87aa", snow: 0.5, rough: 0.56 },
      { seed: 27, base: 0.7, amp: 0.1, c: "#2c5677", rough: 0.5 },
    ],
    lake: { y: 0.7, c: ["#1f6f9e", "#0b3a5c"] },
    front: [{ seed: 33, base: 0.95, amp: 0.1, c: "#1d3b33", rough: 0.45 }],
    extras: "heroYurts",
  },
  issyk: {
    sky: ["#9fd3ef", "#eaf6fc"],
    sun: { x: 0.8, y: 0.2, r: 0.07, c: "#fde68a" },
    layers: [
      { seed: 7, base: 0.5, amp: 0.32, c: "#93b4cf", snow: 0.34, rough: 0.58 },
      { seed: 19, base: 0.58, amp: 0.2, c: "#5d86ab", snow: 0.44, rough: 0.56 },
    ],
    lake: { y: 0.6, c: ["#2b86bf", "#0c4a6e"] },
    front: [{ seed: 5, base: 0.94, amp: 0.08, c: "#e4cf9b", rough: 0.4 }],
  },
  alaarcha: {
    sky: ["#b9dcf0", "#f2f8fb"],
    layers: [
      { seed: 31, base: 0.55, amp: 0.5, c: "#8aa7bf", snow: 0.3, rough: 0.62 },
      { seed: 44, base: 0.7, amp: 0.36, c: "#4b6f8c", snow: 0.42, rough: 0.6 },
      { seed: 9, base: 0.9, amp: 0.15, c: "#2f5d4a", rough: 0.5 },
    ],
    extras: "firs",
  },
  sonkul: {
    sky: ["#a5cfe9", "#f6efe0"],
    sun: { x: 0.22, y: 0.24, r: 0.06, c: "#fde68a" },
    layers: [
      { seed: 3, base: 0.5, amp: 0.2, c: "#9fb8c9", snow: 0.38, rough: 0.5 },
      { seed: 12, base: 0.58, amp: 0.1, c: "#6f9a7a", rough: 0.45 },
    ],
    lake: { y: 0.6, c: ["#3c8fbf", "#155e86"] },
    front: [{ seed: 2, base: 0.92, amp: 0.07, c: "#86a96b", rough: 0.4 }],
    extras: "yurts",
  },
  tashrabat: {
    sky: ["#b8d8ea", "#f7f1e3"],
    layers: [
      { seed: 52, base: 0.52, amp: 0.3, c: "#9caabb", snow: 0.33, rough: 0.58 },
      { seed: 61, base: 0.68, amp: 0.24, c: "#8c9a6a", rough: 0.55 },
      { seed: 70, base: 0.92, amp: 0.08, c: "#b5a46e", rough: 0.4 },
    ],
    extras: "caravan",
  },
  altyn: {
    sky: ["#a7d0ea", "#eef6fa"],
    layers: [
      { seed: 81, base: 0.52, amp: 0.45, c: "#9ab3c9", snow: 0.34, rough: 0.6 },
      { seed: 88, base: 0.72, amp: 0.28, c: "#3f6b5a", rough: 0.6 },
      { seed: 93, base: 0.94, amp: 0.08, c: "#5d7f55", rough: 0.45 },
    ],
    extras: "springs",
  },
  skazka: {
    sky: ["#f6d6a8", "#fdf3e1"],
    sun: { x: 0.75, y: 0.2, r: 0.07, c: "#fff3c4" },
    layers: [{ seed: 101, base: 0.45, amp: 0.15, c: "#b9c7d6", snow: 0.37, rough: 0.5 }],
    lake: { y: 0.5, c: ["#4a9cc9", "#1d6f9e"] },
    front: [
      { seed: 111, base: 0.74, amp: 0.26, c: "#c2563a", rough: 0.64 },
      { seed: 121, base: 0.88, amp: 0.2, c: "#9a3b26", rough: 0.64 },
      { seed: 131, base: 1.0, amp: 0.08, c: "#e0a46a", rough: 0.5 },
    ],
  },
  osh: {
    sky: ["#cfe3ee", "#fbf4e6"],
    sun: { x: 0.2, y: 0.22, r: 0.06, c: "#fde68a" },
    layers: [
      { seed: 141, base: 0.62, amp: 0.15, c: "#b7c3cc", rough: 0.5 },
      { seed: 151, base: 0.78, amp: 0.42, c: "#8f7a63", rough: 0.66 },
      { seed: 161, base: 0.97, amp: 0.05, c: "#d9c9a8", rough: 0.4 },
    ],
    extras: "town",
  },
  karakol: {
    sky: ["#9fcbe8", "#eef6fb"],
    layers: [
      { seed: 171, base: 0.52, amp: 0.45, c: "#9fb6cc", snow: 0.36, rough: 0.6 },
      { seed: 181, base: 0.66, amp: 0.25, c: "#6b8aa5", snow: 0.46, rough: 0.58 },
    ],
    lake: { y: 0.68, c: ["#2bb5b8", "#0e7490"] },
    front: [{ seed: 191, base: 0.94, amp: 0.1, c: "#4f6f52", rough: 0.5 }],
    extras: "firs",
  },
};

function Fir({ x, y, k, c = "#1f4d3a" }) {
  return <path d={`M${x} ${y - 18 * k} L${x + 6 * k} ${y} L${x - 6 * k} ${y} Z`} fill={c} />;
}

function Yurt({ x, y, k }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${k})`}>
      <rect x="-12" y="-10" width="24" height="10" fill="#f8fafc" />
      <path d="M-13 -10 Q0 -23 13 -10 Z" fill="#eef2f6" />
      <rect x="-12" y="-9" width="24" height="2" fill="#b45309" />
      <rect x="-3" y="-7" width="6" height="7" fill="#7c2d12" />
    </g>
  );
}

function Extras({ kind, w, h }) {
  const s = h / 260;
  if (kind === "firs") {
    const spots = [[0.04, 0.99, 1.3], [0.09, 1.0, 1.1], [0.14, 0.98, 1.5], [0.2, 1.0, 1], [0.8, 1.0, 1.1], [0.86, 0.98, 1.5], [0.93, 1.0, 1.2]];
    return spots.map(([x, y, k], i) => <Fir key={i} x={x * w} y={y * h} k={k * s} />);
  }
  if (kind === "yurts" || kind === "heroYurts") {
    const spots = kind === "yurts"
      ? [[0.62, 0.9, 1], [0.71, 0.92, 1.25], [0.79, 0.89, 0.85]]
      : [[0.66, 0.93, 0.55], [0.72, 0.95, 0.7], [0.78, 0.92, 0.5]];
    return spots.map(([x, y, k], i) => <Yurt key={i} x={x * w} y={y * h} k={k * s} />);
  }
  if (kind === "caravan") {
    return (
      <g transform={`translate(${0.5 * w} ${0.93 * h}) scale(${s})`}>
        <rect x="-52" y="-26" width="12" height="26" fill="#9c8b6e" />
        <rect x="40" y="-26" width="12" height="26" fill="#9c8b6e" />
        <rect x="-46" y="-22" width="92" height="22" fill="#a8977a" />
        <path d="M-15 -22 Q0 -44 15 -22 Z" fill="#b8a888" />
        <path d="M-5 0 V-9 Q0 -15 5 -9 V0 Z" fill="#4a3b2a" />
        <rect x="-36" y="-14" width="5" height="6" fill="#6b5a44" />
        <rect x="31" y="-14" width="5" height="6" fill="#6b5a44" />
      </g>
    );
  }
  if (kind === "springs") {
    return (
      <g>
        {[[0.08, 1.0, 1.4], [0.15, 0.99, 1.1], [0.84, 1.0, 1.3], [0.91, 0.98, 1.6]].map(([x, y, k], i) => (
          <Fir key={i} x={x * w} y={y * h} k={k * s} c="#24493b" />
        ))}
        <ellipse cx={0.5 * w} cy={0.93 * h} rx={46 * s} ry={7 * s} fill="#7dd3fc" />
        {[-18, 0, 18].map((dx, i) => (
          <path
            key={i}
            d={`M${0.5 * w + dx * s} ${0.9 * h} q${-6 * s} ${-10 * s} 0 ${-20 * s} q${6 * s} ${-10 * s} 0 ${-20 * s}`}
            stroke="#ffffff"
            strokeWidth={2.2 * s}
            strokeLinecap="round"
            fill="none"
            opacity="0.7"
          />
        ))}
      </g>
    );
  }
  if (kind === "town") {
    const houses = [[0.1, 14, 10], [0.2, 18, 12], [0.32, 12, 9], [0.62, 16, 11], [0.74, 20, 13], [0.86, 14, 10]];
    return (
      <g>
        {houses.map(([x, hw, hh], i) => (
          <g key={i} transform={`translate(${x * w} ${0.99 * h}) scale(${s})`}>
            <rect x={-hw / 2} y={-hh} width={hw} height={hh} fill="#e9dcc2" />
            <path d={`M${-hw / 2 - 2} ${-hh} L0 ${-hh - 7} L${hw / 2 + 2} ${-hh} Z`} fill="#b45309" />
          </g>
        ))}
        <g transform={`translate(${0.47 * w} ${0.99 * h}) scale(${s})`}>
          <rect x="-3" y="-44" width="6" height="44" fill="#e9dcc2" />
          <path d="M-5 -44 Q0 -54 5 -44 Z" fill="#0f766e" />
          <rect x="6" y="-16" width="26" height="16" fill="#e9dcc2" />
          <path d="M8 -16 Q19 -32 30 -16 Z" fill="#0f766e" />
        </g>
      </g>
    );
  }
  return null;
}

function Scene({ variant, w = 400, h = 260, label, className = "" }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const cfg = SCENES[variant];
  const back = useMemo(() => cfg.layers.map((l) => ridgePath(l.seed, w, h, l.base * h, l.amp * h, l.rough || 0.56)), [variant, w, h]);
  const front = useMemo(() => (cfg.front || []).map((l) => ridgePath(l.seed, w, h, l.base * h, l.amp * h, l.rough || 0.5)), [variant, w, h]);
  const stops = cfg.sky;

  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      preserveAspectRatio="xMidYMid slice"
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={className}
    >
      <defs>
        <linearGradient id={`sky${uid}`} x1="0" y1="0" x2="0" y2="1">
          {stops.map((c, i) => (
            <stop key={i} offset={i / (stops.length - 1)} stopColor={c} />
          ))}
        </linearGradient>
        {cfg.lake && (
          <linearGradient id={`lake${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={cfg.lake.c[0]} />
            <stop offset="1" stopColor={cfg.lake.c[1]} />
          </linearGradient>
        )}
        {back.map((p, i) => (
          <clipPath key={i} id={`clip${uid}${i}`}>
            <path d={p} />
          </clipPath>
        ))}
      </defs>
      <rect width={w} height={h} fill={`url(#sky${uid})`} />
      {cfg.sun && <circle cx={cfg.sun.x * w} cy={cfg.sun.y * h} r={cfg.sun.r * h} fill={cfg.sun.c} opacity="0.9" />}
      {back.map((p, i) => (
        <g key={i}>
          <path d={p} fill={cfg.layers[i].c} />
          {cfg.layers[i].snow && (
            <rect x="0" y="0" width={w} height={cfg.layers[i].snow * h} fill="#ffffff" opacity="0.92" clipPath={`url(#clip${uid}${i})`} />
          )}
        </g>
      ))}
      {cfg.lake && (
        <g>
          <rect x="0" y={cfg.lake.y * h} width={w} height={h - cfg.lake.y * h} fill={`url(#lake${uid})`} />
          {[0.06, 0.13, 0.21].map((dy, i) => (
            <rect
              key={i}
              x={w * (0.15 + i * 0.22)}
              y={(cfg.lake.y + dy) * h}
              width={w * 0.18}
              height={Math.max(1, h / 260)}
              fill="#ffffff"
              opacity="0.35"
            />
          ))}
        </g>
      )}
      {front.map((p, i) => (
        <path key={i} d={p} fill={cfg.front[i].c} />
      ))}
      {cfg.extras && <Extras kind={cfg.extras} w={w} h={h} />}
    </svg>
  );
}

/* Tunduk, the crown of the yurt, as the brand mark */
function TundukMark({ className = "" }) {
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
      <circle cx="20" cy="20" r="18" fill="#075985" />
      <circle cx="20" cy="20" r="11" fill="none" stroke="#fbbf24" strokeWidth="2.4" />
      <path d="M12 14 L28 14 M12 20 L28 20 M12 26 L28 26" stroke="#fbbf24" strokeWidth="2" strokeLinecap="round" />
      <path d="M14 13 Q20 20 14 27 M26 13 Q20 20 26 27" stroke="#fbbf24" strokeWidth="1.6" fill="none" />
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* Shared UI                                                           */
/* ------------------------------------------------------------------ */

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

function Modal({ open, onClose, labelledBy, children, size = "max-w-2xl" }) {
  const panelRef = useRef(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) return undefined;
    const previous = document.activeElement;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const timer = setTimeout(() => {
      const panel = panelRef.current;
      if (!panel) return;
      const preferred = panel.querySelector("[data-autofocus]") || panel.querySelector(FOCUSABLE);
      (preferred || panel).focus();
    }, 30);
    const onKey = (e) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        onCloseRef.current();
        return;
      }
      if (e.key === "Tab" && panelRef.current) {
        const items = Array.from(panelRef.current.querySelectorAll(FOCUSABLE));
        if (!items.length) return;
        const first = items[0];
        const last = items[items.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
      if (previous && previous.focus) previous.focus();
    };
  }, [open]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-3 sm:p-6">
      <div className="nb-backdrop absolute inset-0 bg-sky-950/60 backdrop-blur-sm" onClick={() => onCloseRef.current()} aria-hidden="true" />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
        tabIndex={-1}
        className={`nb-modal relative w-full ${size} overflow-y-auto rounded-3xl bg-white shadow-2xl outline-none`}
        style={{ maxHeight: "92vh" }}
      >
        {children}
      </div>
    </div>
  );
}

function Stepper({ id, value, min, max, onChange, lessLabel, moreLabel, describedBy }) {
  return (
    <div className="flex h-12 items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-1.5">
      <button
        type="button"
        onClick={() => onChange(Math.max(min, value - 1))}
        disabled={value <= min}
        aria-label={lessLabel}
        className="nb-press grid h-9 w-9 place-items-center rounded-lg text-sky-900 hover:bg-white disabled:opacity-30 disabled:hover:bg-transparent"
      >
        <Minus size={16} aria-hidden="true" />
      </button>
      <output id={id} aria-live="polite" aria-describedby={describedBy} className="nb-num min-w-8 text-center text-base font-semibold text-slate-900">
        {value}
      </output>
      <button
        type="button"
        onClick={() => onChange(Math.min(max, value + 1))}
        disabled={value >= max}
        aria-label={moreLabel}
        className="nb-press grid h-9 w-9 place-items-center rounded-lg text-sky-900 hover:bg-white disabled:opacity-30 disabled:hover:bg-transparent"
      >
        <Plus size={16} aria-hidden="true" />
      </button>
    </div>
  );
}

function FieldError({ id, message }) {
  if (!message) return null;
  return (
    <p id={id} className="mt-1.5 flex items-start gap-1.5 text-sm text-rose-700">
      <AlertTriangle size={14} className="mt-0.5 shrink-0" aria-hidden="true" />
      {message}
    </p>
  );
}

const labelCls = "mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-500";
const inputCls =
  "h-12 w-full rounded-xl border bg-slate-50 px-3 text-base text-slate-900 transition-colors placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-600";
const borderFor = (err) => (err ? "border-rose-400" : "border-slate-200");

function LanguageSwitch({ lang, setLang, label, compact }) {
  const options = [
    { id: "en", short: "EN", full: "English" },
    { id: "ru", short: "RU", full: "Русский" },
  ];
  return (
    <div role="group" aria-label={label} className="flex items-center rounded-full border border-slate-200 bg-slate-50 p-0.5">
      <Languages size={15} className="mx-1.5 text-slate-500" aria-hidden="true" />
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          lang={o.id}
          onClick={() => setLang(o.id)}
          aria-pressed={lang === o.id}
          className={`nb-press rounded-full px-2.5 py-1 text-sm font-semibold transition-colors ${
            lang === o.id ? "bg-sky-800 text-white shadow-sm" : "text-slate-600 hover:text-sky-900"
          }`}
        >
          {compact ? (
            <>
              <span aria-hidden="true">{o.short}</span>
              <span className="sr-only">{o.full}</span>
            </>
          ) : (
            <>
              <span className="lg:hidden" aria-hidden="true">{o.short}</span>
              <span className="hidden lg:inline">{o.full}</span>
              <span className="sr-only lg:hidden">{o.full}</span>
            </>
          )}
        </button>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Header                                                              */
/* ------------------------------------------------------------------ */

const NAV = [
  { key: "explore", target: "explore" },
  { key: "tours", target: "tours" },
  { key: "process", target: "process" },
  { key: "orders", target: "orders" },
  { key: "info", target: "info" },
  { key: "about", target: "about" },
];

function Header({ t, lang, setLang, user, onSignIn, onSignOut }) {
  const [open, setOpen] = useState(false);
  const menuBtn = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === "Escape") {
        setOpen(false);
        if (menuBtn.current) menuBtn.current.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  const go = (e, target) => {
    e.preventDefault();
    setOpen(false);
    scrollToSection(target);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/70 bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4 sm:px-6 lg:px-8">
        <a href="#explore" onClick={(e) => go(e, "explore")} aria-label={t.header.home} className="flex shrink-0 items-center gap-2.5 rounded-lg">
          <TundukMark className="h-8 w-8" />
          <span className="nb-display text-lg font-semibold tracking-tight text-sky-950">
            Nomad<span className="text-amber-500">Booking</span>
          </span>
        </a>

        <nav aria-label={t.header.mainNav} className="ml-6 hidden xl:block">
          <ul className="flex items-center gap-1">
            {NAV.map((n) => (
              <li key={n.key}>
                <a
                  href={`#${n.target}`}
                  onClick={(e) => go(e, n.target)}
                  className="nb-link rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:text-sky-900"
                >
                  {t.nav[n.key]}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="ml-auto flex items-center gap-2">
          <LanguageSwitch lang={lang} setLang={setLang} label={t.header.language} />
          <div className="hidden items-center gap-2 md:flex">
            {user ? (
              <div className="flex items-center gap-2">
                <span className="flex items-center gap-2 text-sm font-medium text-slate-700">
                  <span className="grid h-8 w-8 place-items-center rounded-full bg-amber-100 text-sm font-bold text-amber-800" aria-hidden="true">
                    {user.name.slice(0, 1).toUpperCase()}
                  </span>
                  <span className="hidden lg:inline">{t.header.hi(user.name)}</span>
                </span>
                <button type="button" onClick={onSignOut} className="nb-press rounded-full px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100">
                  {t.header.signOut}
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={onSignIn}
                className="nb-press flex items-center gap-1.5 rounded-full px-3 py-2 text-sm font-semibold text-sky-900 hover:bg-sky-50"
              >
                <User size={16} aria-hidden="true" />
                {t.header.signIn}
              </button>
            )}
            <button
              type="button"
              onClick={() => scrollToSection("tours")}
              className="nb-press rounded-full bg-sky-800 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-sky-900"
            >
              {t.header.book}
            </button>
          </div>
          <button
            ref={menuBtn}
            type="button"
            className="nb-press grid h-10 w-10 place-items-center rounded-full text-sky-950 hover:bg-slate-100 xl:hidden"
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-label={open ? t.header.closeMenu : t.header.openMenu}
            onClick={() => setOpen((v) => !v)}
          >
            {open ? <X size={22} aria-hidden="true" /> : <Menu size={22} aria-hidden="true" />}
          </button>
        </div>
      </div>

      {open && (
        <div id="mobile-menu" className="nb-menu border-t border-slate-200 bg-white xl:hidden">
          <nav aria-label={t.header.mainNav} className="px-4 py-3">
            <ul className="flex flex-col">
              {NAV.map((n) => (
                <li key={n.key}>
                  <a
                    href={`#${n.target}`}
                    onClick={(e) => go(e, n.target)}
                    className="flex items-center justify-between rounded-xl px-3 py-3 text-base font-medium text-slate-800 hover:bg-slate-50"
                  >
                    {t.nav[n.key]}
                    <ArrowRight size={16} className="text-slate-400" aria-hidden="true" />
                  </a>
                </li>
              ))}
            </ul>
            <div className="mt-3 flex flex-col gap-2 border-t border-slate-100 pt-3">
              {user ? (
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    onSignOut();
                  }}
                  className="rounded-xl border border-slate-200 px-4 py-3 text-left text-base font-medium text-slate-700"
                >
                  {t.header.hi(user.name)} · {t.header.signOut}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    onSignIn();
                  }}
                  className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-3 text-base font-semibold text-sky-900"
                >
                  <User size={18} aria-hidden="true" />
                  {t.header.signIn}
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  scrollToSection("tours");
                }}
                className="rounded-xl bg-sky-800 px-4 py-3 text-base font-semibold text-white"
              >
                {t.header.book}
              </button>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}

/* ------------------------------------------------------------------ */
/* Hero + transport search                                             */
/* ------------------------------------------------------------------ */

function validateSearch(s, today) {
  const e = {};
  if (s.from === s.to) e.to = "same";
  if (!s.depart) e.depart = "departRequired";
  else if (s.depart < today) e.depart = "departPast";
  if (s.ret && s.depart && s.ret < s.depart) e.ret = "returnBefore";
  return e;
}

function Hero({ t, lang }) {
  const today = isoDate(new Date());
  const [form, setForm] = useState({ from: "bishkek", to: "karakol", depart: isoDate(addDays(7)), ret: "", pax: 2 });
  const [errors, setErrors] = useState({});
  const [query, setQuery] = useState(null);
  const [chosen, setChosen] = useState(null);
  const [swapTurn, setSwapTurn] = useState(false);
  const resultsRef = useRef(null);

  const update = (patch) => {
    const next = { ...form, ...patch };
    setForm(next);
    if (Object.keys(errors).length) setErrors(validateSearch(next, today));
  };

  const swap = () => {
    update({ from: form.to, to: form.from });
    setSwapTurn((v) => !v);
  };

  const submit = (e) => {
    e.preventDefault();
    const errs = validateSearch(form, today);
    setErrors(errs);
    if (Object.keys(errs).length) {
      const first = ["to", "depart", "ret"].find((k) => errs[k]);
      const el = document.getElementById(`search-${first}`);
      if (el) el.focus();
      return;
    }
    setQuery({ ...form });
    setChosen(null);
    setTimeout(() => {
      if (resultsRef.current) resultsRef.current.focus();
    }, 50);
  };

  const result = useMemo(() => (query ? buildRoutes(query.from, query.to) : null), [query]);

  const fmtDuration = (hrs) => {
    const total = Math.max(30, Math.round((hrs * 60) / 15) * 15);
    return t.search.duration(Math.floor(total / 60), total % 60);
  };

  const err = (k) => (errors[k] ? t.search.errors[errors[k]] : "");

  return (
    <section id="explore" className="relative scroll-mt-16" aria-labelledby="hero-title">
      <div className="relative overflow-hidden">
        <Scene variant="hero" w={1440} h={720} label={t.hero.scene} className="absolute inset-0 h-full w-full" />
        <div className="absolute inset-0 bg-gradient-to-r from-sky-950/80 via-sky-950/45 to-sky-950/10" aria-hidden="true" />
        <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-sky-950/50 to-transparent" aria-hidden="true" />
        <div className="relative mx-auto max-w-7xl px-4 pb-40 pt-16 sm:px-6 sm:pt-24 lg:px-8 lg:pb-48 lg:pt-28">
          <div className="nb-rise max-w-3xl">
            <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-amber-300">
              <Mountain size={15} aria-hidden="true" />
              {t.hero.eyebrow}
            </p>
            <h1 id="hero-title" className="nb-display nb-balance mt-4 text-3xl font-semibold leading-tight text-white sm:text-5xl sm:leading-tight">
              {t.hero.title}
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-sky-50/90 sm:text-lg">{t.hero.sub}</p>
            <button
              type="button"
              onClick={() => scrollToSection("tours")}
              className="nb-press mt-7 inline-flex items-center gap-2 rounded-full bg-amber-400 px-5 py-3 text-sm font-bold text-sky-950 shadow-lg shadow-sky-950/20 hover:bg-amber-300"
            >
              <Compass size={17} aria-hidden="true" />
              {t.hero.cta}
            </button>
          </div>
        </div>
      </div>

      <div className="relative mx-auto -mt-32 max-w-7xl px-4 sm:px-6 lg:-mt-36 lg:px-8">
        <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-2xl shadow-sky-950/10 sm:p-7">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-2">
            <h2 className="nb-display text-lg font-semibold text-sky-950 sm:text-xl">{t.search.title}</h2>
            <p className="text-sm text-slate-500">{t.search.hint}</p>
          </div>

          <form onSubmit={submit} noValidate className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-12 lg:items-start">
            <fieldset className="md:col-span-2 lg:col-span-4">
              <legend className="sr-only">
                {t.search.from} / {t.search.to}
              </legend>
              <div className="flex items-start gap-2">
                <div className="min-w-0 flex-1">
                  <label htmlFor="search-from" className={labelCls}>
                    {t.search.from}
                  </label>
                  <div className="relative">
                    <MapPin size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sky-700" aria-hidden="true" />
                    <select
                      id="search-from"
                      value={form.from}
                      onChange={(e) => update({ from: e.target.value })}
                      className={`${inputCls} ${borderFor(false)} appearance-none pl-9`}
                    >
                      {CITIES.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c[lang]}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={swap}
                  aria-label={t.search.swap}
                  title={t.search.swap}
                  className="nb-press mt-6 grid h-12 w-10 shrink-0 place-items-center rounded-xl border border-slate-200 bg-white text-sky-800 hover:border-sky-300 hover:bg-sky-50"
                >
                  <ArrowLeftRight size={17} aria-hidden="true" className="nb-swap" style={{ transform: swapTurn ? "rotate(180deg)" : "none" }} />
                </button>
                <div className="min-w-0 flex-1">
                  <label htmlFor="search-to" className={labelCls}>
                    {t.search.to}
                  </label>
                  <div className="relative">
                    <MapPin size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-amber-600" aria-hidden="true" />
                    <select
                      id="search-to"
                      value={form.to}
                      onChange={(e) => update({ to: e.target.value })}
                      aria-invalid={!!errors.to}
                      aria-describedby={errors.to ? "search-to-err" : undefined}
                      className={`${inputCls} ${borderFor(errors.to)} appearance-none pl-9`}
                    >
                      {CITIES.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c[lang]}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
              <FieldError id="search-to-err" message={err("to")} />
            </fieldset>

            <fieldset className="md:col-span-2 lg:col-span-4">
              <legend className="sr-only">{t.search.dates}</legend>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label htmlFor="search-depart" className={labelCls}>
                    {t.search.depart}
                  </label>
                  <input
                    id="search-depart"
                    type="date"
                    min={today}
                    value={form.depart}
                    onChange={(e) => update({ depart: e.target.value })}
                    aria-invalid={!!errors.depart}
                    aria-describedby={errors.depart ? "search-depart-err" : undefined}
                    className={`${inputCls} ${borderFor(errors.depart)}`}
                  />
                </div>
                <div>
                  <label htmlFor="search-ret" className={`${labelCls} truncate`}>
                    {t.search.ret}
                  </label>
                  <input
                    id="search-ret"
                    type="date"
                    min={form.depart || today}
                    value={form.ret}
                    onChange={(e) => update({ ret: e.target.value })}
                    aria-invalid={!!errors.ret}
                    aria-describedby={errors.ret ? "search-ret-err" : undefined}
                    className={`${inputCls} ${borderFor(errors.ret)}`}
                  />
                </div>
              </div>
              <FieldError id="search-depart-err" message={err("depart")} />
              <FieldError id="search-ret-err" message={err("ret")} />
            </fieldset>

            <div className="lg:col-span-2">
              <span id="search-pax-label" className={labelCls}>
                {t.search.pax}
              </span>
              <div role="group" aria-labelledby="search-pax-label">
                <Stepper
                  id="search-pax"
                  value={form.pax}
                  min={1}
                  max={9}
                  onChange={(v) => update({ pax: v })}
                  lessLabel={t.search.less}
                  moreLabel={t.search.more}
                />
              </div>
            </div>

            <div className="lg:col-span-2">
              <span className="mb-1.5 hidden text-xs lg:block" aria-hidden="true">
                &nbsp;
              </span>
              <button
                type="submit"
                className="nb-press flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-sky-800 px-4 text-base font-semibold text-white shadow-md shadow-sky-900/20 hover:bg-sky-900"
              >
                <Search size={18} aria-hidden="true" />
                {t.search.submit}
              </button>
            </div>
          </form>

          {query && result && (
            <div ref={resultsRef} tabIndex={-1} className="nb-rise mt-7 border-t border-slate-100 pt-6 outline-none" aria-live="polite">
              <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">{t.search.heading}</h3>
                  <p className="nb-display mt-1 text-lg font-semibold text-sky-950">
                    {cityName(query.from, lang)} <span className="text-amber-500" aria-hidden="true">→</span>
                    <span className="sr-only"> – </span> {cityName(query.to, lang)}
                  </p>
                </div>
                <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-600">
                  <span className="flex items-center gap-1.5">
                    <CalendarDays size={15} className="text-sky-700" aria-hidden="true" />
                    {formatDate(query.depart, lang)}
                    {" · "}
                    {query.ret ? t.search.returnOn(formatDate(query.ret, lang)) : t.search.oneWay}
                  </span>
                  <span className="flex items-center gap-1.5">
                    <Users size={15} className="text-sky-700" aria-hidden="true" />
                    {t.search.paxCount(query.pax)}
                  </span>
                  <span className="nb-num flex items-center gap-1.5">
                    <MapPin size={15} className="text-sky-700" aria-hidden="true" />
                    {t.search.roadKm(formatNumber(result.km, lang))}
                  </span>
                </p>
              </div>

              <ul className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
                {result.routes.map((r) => {
                  const Icon = r.icon;
                  const isChosen = chosen === r.id;
                  const total = r.per === "person" ? r.price * query.pax : r.price;
                  return (
                    <li
                      key={r.id}
                      className={`flex items-center gap-4 rounded-2xl border p-4 transition-colors ${
                        isChosen ? "border-amber-300 bg-amber-50" : "border-slate-200 bg-white hover:border-sky-200"
                      }`}
                    >
                      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-sky-50 text-sky-800">
                        <Icon size={20} aria-hidden="true" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold text-slate-900">{t.search.modes[r.id]}</p>
                        <p className="text-sm text-slate-500">{t.search.notes[r.id]}</p>
                        <p className="nb-num mt-1 flex items-center gap-1.5 text-sm text-slate-600">
                          <Clock size={14} aria-hidden="true" />
                          {fmtDuration(r.hours)}
                        </p>
                      </div>
                      <div className="flex shrink-0 flex-col items-end gap-2 text-right">
                        <div>
                          <p className="nb-num font-bold text-sky-950">
                            {formatNumber(r.price, lang)} {t.search.som}
                          </p>
                          <p className="text-xs text-slate-500">{r.per === "person" ? t.search.perPerson : t.search.perVehicle}</p>
                          {r.per === "person" && query.pax > 1 && (
                            <p className="nb-num text-xs text-slate-500">
                              {t.search.total(t.search.paxCount(query.pax))}: {formatNumber(total, lang)}
                            </p>
                          )}
                        </div>
                        <button
                          type="button"
                          aria-pressed={isChosen}
                          onClick={() => setChosen(isChosen ? null : r.id)}
                          className={`nb-press rounded-full px-3.5 py-1.5 text-sm font-semibold ${
                            isChosen ? "bg-amber-400 text-sky-950" : "border border-sky-200 text-sky-800 hover:bg-sky-50"
                          }`}
                        >
                          {isChosen ? (
                            <span className="flex items-center gap-1">
                              <CheckCircle2 size={14} aria-hidden="true" />
                              {t.search.selected}
                            </span>
                          ) : (
                            t.search.select
                          )}
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
              {chosen && (
                <p className="nb-rise mt-4 flex items-start gap-2 rounded-xl bg-sky-50 px-4 py-3 text-sm text-sky-900" role="status">
                  <CheckCircle2 size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
                  {t.search.chosen(t.search.modes[chosen])}
                </p>
              )}
              <p className="mt-3 flex items-center gap-1.5 text-xs text-slate-500">
                <Info size={13} aria-hidden="true" />
                {t.search.sample}
              </p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Destinations catalog                                                */
/* ------------------------------------------------------------------ */

function DestinationCard({ d, t, lang, onBook }) {
  return (
    <article className="nb-card group flex flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white">
      <div className="relative h-48 overflow-hidden bg-sky-100">
        <Scene variant={d.scene} className="nb-zoom h-full w-full" />
        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          {d.cats.map((c) => (
            <span key={c} className="rounded-full bg-white/90 px-2.5 py-1 text-xs font-semibold text-sky-900 shadow-sm backdrop-blur">
              {t.tours.filters[c]}
            </span>
          ))}
        </div>
        <span
          className="nb-num absolute bottom-3 right-3 flex items-center gap-1 rounded-full bg-sky-950/80 px-2.5 py-1 text-xs font-semibold text-white backdrop-blur"
          aria-label={`${t.tours.rating(d.rating)}, ${t.booking.reviewsCount(d.reviewCount)}`}
        >
          <Star size={12} className="fill-amber-400 text-amber-400" aria-hidden="true" />
          {d.rating.toFixed(1)}
          <span className="font-medium text-sky-200">· {d.reviewCount}</span>
        </span>
      </div>
      <div className="flex flex-1 flex-col p-5">
        <p className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
          <MapPin size={13} className="shrink-0 text-amber-600" aria-hidden="true" />
          {d.region[lang]}
        </p>
        <h3 className="nb-display nb-balance mt-1.5 text-lg font-semibold leading-snug text-sky-950">{d.name[lang]}</h3>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">{d.summary[lang]}</p>
        <dl className="mt-4 grid grid-cols-3 gap-2 border-t border-slate-100 pt-4 text-xs">
          <div>
            <dt className="flex items-center gap-1 text-slate-500">
              <Clock size={12} aria-hidden="true" />
              {t.tours.duration}
            </dt>
            <dd className="nb-num mt-0.5 font-semibold text-slate-800">{t.tours.days(d.days)}</dd>
          </div>
          <div>
            <dt className="flex items-center gap-1 text-slate-500">
              <Sun size={12} aria-hidden="true" />
              {t.tours.season}
            </dt>
            <dd className="mt-0.5 font-semibold text-slate-800">{d.season[lang]}</dd>
          </div>
          <div>
            <dt className="flex items-center gap-1 text-slate-500">
              <Mountain size={12} aria-hidden="true" />
              {t.tours.altitude}
            </dt>
            <dd className="nb-num mt-0.5 font-semibold text-slate-800">
              {formatNumber(d.altitude, lang)} {t.tours.m}
            </dd>
          </div>
        </dl>
        <div className="mt-auto flex items-end justify-between gap-3 pt-5">
          <div>
            <p className="text-xs text-slate-500">{t.tours.from}</p>
            <p className="nb-num text-lg font-bold leading-tight text-sky-950">
              {formatUsd(d.price, lang)}
              <span className="ml-1 text-xs font-medium text-slate-500">{t.tours.perPerson}</span>
            </p>
            <p className="text-xs font-medium text-amber-700">{t.tours.sample}</p>
          </div>
          <button
            type="button"
            onClick={() => onBook(d)}
            aria-label={`${t.tours.bookNow}: ${d.name[lang]}`}
            className="nb-press shrink-0 rounded-full bg-sky-800 px-4 py-2.5 text-sm font-semibold text-white hover:bg-sky-900"
          >
            {t.tours.bookNow}
          </button>
        </div>
      </div>
    </article>
  );
}

function Catalog({ t, lang, onBook }) {
  const [filter, setFilter] = useState("all");
  const tabRefs = useRef({});
  const list = filter === "all" ? DESTINATIONS : DESTINATIONS.filter((d) => d.cats.includes(filter));

  const onKeyDown = (e, idx) => {
    let next = null;
    if (e.key === "ArrowRight") next = (idx + 1) % CATEGORIES.length;
    if (e.key === "ArrowLeft") next = (idx - 1 + CATEGORIES.length) % CATEGORIES.length;
    if (e.key === "Home") next = 0;
    if (e.key === "End") next = CATEGORIES.length - 1;
    if (next !== null) {
      e.preventDefault();
      const key = CATEGORIES[next];
      setFilter(key);
      if (tabRefs.current[key]) tabRefs.current[key].focus();
    }
  };

  return (
    <section id="tours" className="scroll-mt-16 py-20 sm:py-24" aria-labelledby="tours-title">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-widest text-amber-700">{t.tours.eyebrow}</p>
            <h2 id="tours-title" className="nb-display nb-balance mt-2 text-2xl font-semibold text-sky-950 sm:text-3xl">
              {t.tours.title}
            </h2>
            <p className="mt-3 text-base leading-relaxed text-slate-600">{t.tours.sub}</p>
          </div>
          <div className="overflow-x-auto pb-1">
            <div role="tablist" aria-label={t.tours.filterLabel} className="inline-flex gap-1 rounded-full border border-slate-200 bg-slate-50 p-1">
              {CATEGORIES.map((c, i) => {
                const active = filter === c;
                return (
                  <button
                    key={c}
                    ref={(el) => (tabRefs.current[c] = el)}
                    role="tab"
                    id={`tab-${c}`}
                    aria-selected={active}
                    aria-controls="tours-panel"
                    tabIndex={active ? 0 : -1}
                    onClick={() => setFilter(c)}
                    onKeyDown={(e) => onKeyDown(e, i)}
                    className={`nb-press whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
                      active ? "bg-white text-sky-900 shadow-sm ring-1 ring-amber-300" : "text-slate-600 hover:text-sky-900"
                    }`}
                  >
                    {t.tours.filters[c]}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div id="tours-panel" role="tabpanel" aria-labelledby={`tab-${filter}`} className="mt-10">
          <p className="nb-num mb-4 text-sm text-slate-500" aria-live="polite">
            {t.tours.count(list.length)}
          </p>
          <div key={filter} className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {list.map((d, i) => (
              <div key={d.id} className="nb-rise flex" style={{ animationDelay: `${i * 50}ms` }}>
                <DestinationCard d={d} t={t} lang={lang} onBook={onBook} />
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Travel info                                                         */
/* ------------------------------------------------------------------ */

function InfoCard({ icon: Icon, title, children }) {
  return (
    <article className="flex flex-col rounded-3xl border border-slate-200 bg-white p-6 sm:p-7">
      <div className="flex items-center gap-3">
        <span className="grid h-11 w-11 place-items-center rounded-2xl bg-sky-50 text-sky-800">
          <Icon size={20} aria-hidden="true" />
        </span>
        <h3 className="nb-display text-lg font-semibold text-sky-950">{title}</h3>
      </div>
      <div className="mt-4 flex-1 text-sm leading-relaxed text-slate-600">{children}</div>
    </article>
  );
}

function TravelInfo({ t }) {
  const i = t.info;
  return (
    <section id="info" className="scroll-mt-16 bg-slate-50 py-20 sm:py-24" aria-labelledby="info-title">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-widest text-amber-700">{i.eyebrow}</p>
          <h2 id="info-title" className="nb-display mt-2 text-2xl font-semibold text-sky-950 sm:text-3xl">
            {i.title}
          </h2>
          <p className="mt-3 text-base leading-relaxed text-slate-600">{i.sub}</p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2">
          <InfoCard icon={FileCheck} title={i.visa.title}>
            <p>{i.visa.body}</p>
            <p className="mt-4 flex items-start gap-2 rounded-2xl bg-amber-50 p-3.5 text-amber-900">
              <AlertTriangle size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
              {i.visa.note}
            </p>
          </InfoCard>

          <InfoCard icon={Wallet} title={i.money.title}>
            <ul className="space-y-2.5">
              {i.money.points.map((p, idx) => (
                <li key={idx} className="flex gap-2.5">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500" aria-hidden="true" />
                  <span>{p}</span>
                </li>
              ))}
            </ul>
          </InfoCard>

          <InfoCard icon={Lightbulb} title={i.tips.title}>
            <dl className="space-y-3">
              {i.tips.points.map(([k, v]) => (
                <div key={k} className="grid grid-cols-1 gap-0.5 sm:grid-cols-4 sm:gap-3">
                  <dt className="font-semibold text-sky-900">{k}</dt>
                  <dd className="sm:col-span-3">{v}</dd>
                </div>
              ))}
            </dl>
          </InfoCard>

          <article className="flex flex-col rounded-3xl bg-sky-950 p-6 text-white sm:p-7">
            <div className="flex items-center gap-3">
              <span className="grid h-11 w-11 place-items-center rounded-2xl bg-white/10 text-amber-300">
                <Phone size={20} aria-hidden="true" />
              </span>
              <h3 className="nb-display text-lg font-semibold">{i.emergency.title}</h3>
            </div>
            <ul className="mt-5 grid grid-cols-2 gap-3">
              {i.emergency.items.map(([num, label]) => (
                <li key={num} className="rounded-2xl bg-white/5 p-4 ring-1 ring-white/10">
                  <p className="nb-display nb-num text-2xl font-semibold text-amber-300">{num}</p>
                  <p className="mt-1 text-sm text-sky-100">{label}</p>
                </li>
              ))}
            </ul>
            <div className="mt-3 rounded-2xl border border-dashed border-white/25 p-4">
              <p className="text-sm font-semibold">{i.emergency.embassy}</p>
              <p className="mt-0.5 text-sm text-sky-100">{i.emergency.embassyNote}</p>
            </div>
            <p className="mt-4 flex items-start gap-2 text-xs leading-relaxed text-sky-200">
              <Info size={14} className="mt-0.5 shrink-0" aria-hidden="true" />
              {i.emergency.note}
            </p>
          </article>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* About + footer                                                      */
/* ------------------------------------------------------------------ */

function About({ t }) {
  const icons = [Heart, ShieldCheck, Globe];
  return (
    <section id="about" className="scroll-mt-16 py-20 sm:py-24" aria-labelledby="about-title">
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-10 px-4 sm:px-6 lg:grid-cols-2 lg:gap-16 lg:px-8">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-amber-700">{t.about.eyebrow}</p>
          <h2 id="about-title" className="nb-display nb-balance mt-2 text-2xl font-semibold text-sky-950 sm:text-3xl">
            {t.about.title}
          </h2>
          <p className="mt-4 max-w-xl text-base leading-relaxed text-slate-600">{t.about.body}</p>
        </div>
        <ul className="grid grid-cols-1 gap-4">
          {t.about.points.map(([title, body], idx) => {
            const Icon = icons[idx];
            return (
              <li key={title} className="flex gap-4 rounded-2xl border border-slate-200 p-5">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-amber-50 text-amber-700">
                  <Icon size={19} aria-hidden="true" />
                </span>
                <div>
                  <p className="font-semibold text-sky-950">{title}</p>
                  <p className="mt-1 text-sm text-slate-600">{body}</p>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

function Footer({ t }) {
  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-8 text-sm text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
        <div className="flex items-center gap-2.5">
          <TundukMark className="h-6 w-6" />
          <span>{t.footer.rights}</span>
        </div>
        <p className="max-w-xl">{t.footer.note}</p>
      </div>
    </footer>
  );
}

/* ------------------------------------------------------------------ */
/* Booking rules: seats, payment terms, refunds                        */
/* ------------------------------------------------------------------ */

const DEPOSIT_RATE = 0.3;
const BALANCE_DUE_DAYS = 7;
const HOLD_MS = 15 * 60 * 1000;
const SOURCES = ["instagram", "tiktok", "google", "friends", "other"];
// Demo card numbers that trigger the failure scenarios; any other valid card succeeds.
const TEST_OUTCOMES = { "4000000000000002": "declined", "4000000000009995": "funds", "4000000000000119": "operator" };

function hashStr(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function shiftIso(iso, n) {
  const d = new Date(iso + "T00:00:00");
  d.setDate(d.getDate() + n);
  return isoDate(d);
}

function daysUntil(iso) {
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  return Math.round((new Date(iso + "T00:00:00") - start) / 86400000);
}

function formatTime(ms, lang) {
  return new Date(ms).toLocaleTimeString(LOCALES[lang], { hour: "2-digit", minute: "2-digit" });
}

function formatStamp(ms, lang) {
  return new Date(ms).toLocaleString(LOCALES[lang], { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
}

function destById(id) {
  return DESTINATIONS.find((d) => d.id === id);
}

function effectiveStatus(o, now) {
  return o.status === "awaiting" && o.holdUntil <= now ? "expired" : o.status;
}

function holdsSeats(o, now) {
  const s = effectiveStatus(o, now);
  return s === "awaiting" || s === "deposit" || s === "paid";
}

// The operator's free seats for a date (stable sample data), minus seats held by orders on this device.
function seatsLeft(dest, date, orders, exceptRef) {
  const h = hashStr(`${dest.id}|${date}`);
  const base = h % 6 === 0 ? 0 : Math.min(dest.capacity, 2 + (h % (dest.capacity - 1)));
  const now = Date.now();
  const taken = orders
    .filter((o) => o.ref !== exceptRef && o.destId === dest.id && o.date === date && holdsSeats(o, now))
    .reduce((sum, o) => sum + o.travelers, 0);
  return Math.max(0, base - taken);
}

function nearestDates(dest, date, need, orders, exceptRef, today) {
  const out = [];
  for (let i = 1; i <= 60 && out.length < 3; i++) {
    for (const cand of [shiftIso(date, -i), shiftIso(date, i)]) {
      if (out.length < 3 && cand >= today && seatsLeft(dest, cand, orders, exceptRef) >= need) out.push(cand);
    }
  }
  return out.sort();
}

function depositAllowed(date) {
  return daysUntil(date) > BALANCE_DUE_DAYS;
}

function dueNow(total, method) {
  if (method === "deposit") return Math.round(total * DEPOSIT_RATE);
  return method === "full" ? total : 0;
}

function cancelTerms(o) {
  const days = daysUntil(o.date);
  const keepRate = days >= 14 ? 0 : days >= 7 ? 0.5 : 1;
  const penalty = Math.min(o.paid, Math.round(o.total * keepRate));
  return { days, keepRate, penalty, refund: o.paid - penalty };
}

function withEvents(o, patch, keys) {
  const at = Date.now();
  return { ...o, ...patch, history: [...o.history, ...keys.map((key) => ({ at, key }))] };
}

function applyPayment(o, kind, res) {
  if (kind === "balance") return withEvents(o, { status: "paid", paid: o.total, card: res.card }, ["balancePaid", "notified", "docs"]);
  const paidKey = o.method === "deposit" ? "depositPaid" : "paid";
  if (!res.ok) {
    return withEvents(o, { status: "operatorRefund", paid: 0, refund: res.amount, card: res.card, holdUntil: 0 }, [
      paidKey,
      "operatorRejected",
      "refund",
    ]);
  }
  return withEvents(o, { status: o.method === "deposit" ? "deposit" : "paid", paid: res.amount, card: res.card, holdUntil: 0 }, [
    paidKey,
    "operatorConfirmed",
    "notified",
    "docs",
  ]);
}

// Ad links carry ?utm_source=instagram|tiktok|google; fall back to the referrer.
function detectSource() {
  try {
    const utm = (new URLSearchParams(window.location.search).get("utm_source") || "").toLowerCase();
    if (SOURCES.includes(utm)) return utm;
    const ref = document.referrer || "";
    if (/instagram\./.test(ref)) return "instagram";
    if (/tiktok\./.test(ref)) return "tiktok";
    if (/google\./.test(ref)) return "google";
  } catch (e) {
    /* no URL access; the customer picks the source by hand */
  }
  return "";
}

function downloadText(name, text) {
  try {
    const url = URL.createObjectURL(new Blob([text], { type: "text/plain;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  } catch (e) {
    /* download blocked; the preview still shows the text */
  }
}

function luhnOk(num) {
  let sum = 0;
  for (let i = 0; i < num.length; i++) {
    let d = Number(num[num.length - 1 - i]);
    if (i % 2) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
  }
  return sum % 10 === 0;
}

function cardBrand(num) {
  if (/^4/.test(num)) return "visa";
  if (/^(5[1-5]|222[1-9]|22[3-9]\d|2[3-6]\d\d|27[01]\d|2720)/.test(num)) return "mastercard";
  if (/^9417/.test(num)) return "elcart";
  return null;
}

function formatCardNumber(num) {
  return num.replace(/(\d{4})(?=\d)/g, "$1 ");
}

function validateCard(c) {
  const e = {};
  const num = c.number.replace(/\D/g, "");
  if (num.length !== 16 || !luhnOk(num)) e.number = "number";
  else if (!cardBrand(num)) e.number = "brand";
  const m = /^(\d{2})\/(\d{2})$/.exec(c.expiry);
  if (!m || +m[1] < 1 || +m[1] > 12) e.expiry = "expiry";
  else if (new Date(2000 + +m[2], +m[1], 1) <= new Date()) e.expiry = "expired";
  if (!/^\d{3}$/.test(c.cvc)) e.cvc = "cvc";
  if (!c.holder.trim()) e.holder = "holder";
  return e;
}

function orderDocs(o) {
  if (o.status === "paid") return ["receipt", "contract", "voucher", "info"];
  if (o.status === "deposit") return ["receipt", "contract", "info"];
  return [];
}

function buildDoc(kind, o, t, lang) {
  const d = destById(o.destId);
  const last = o.history[o.history.length - 1];
  const ctx = {
    ref: o.ref,
    tour: d.name[lang],
    region: d.region[lang],
    days: t.tours.days(d.days),
    date: formatDate(o.date, lang),
    created: formatDate(isoDate(new Date(o.createdAt)), lang),
    issued: formatStamp(last ? last.at : o.createdAt, lang),
    travelers: o.travelers,
    name: o.name,
    email: o.email,
    phone: o.phone,
    total: formatUsd(o.total, lang),
    paid: formatUsd(o.paid, lang),
    balance: formatUsd(o.total - o.paid, lang),
    balanceLeft: o.total - o.paid > 0,
    balanceDate: formatDate(shiftIso(o.date, -BALANCE_DUE_DAYS), lang),
    method: t.orders.methods[o.method],
    deposit: o.method === "deposit",
    card: o.card ? `${t.pay.brands[o.card.brand]} •••• ${o.card.last4}` : "—",
    program: d.program[lang],
    altitude: formatNumber(d.altitude, lang),
    season: d.season[lang],
  };
  return t.docs.build[kind](ctx).join("\n");
}

const STATUS_TONE = {
  awaiting: "bg-amber-100 text-amber-900",
  expired: "bg-slate-100 text-slate-600",
  manager: "bg-sky-100 text-sky-900",
  waitlist: "bg-violet-100 text-violet-900",
  deposit: "bg-teal-100 text-teal-900",
  paid: "bg-emerald-100 text-emerald-800",
  cancelled: "bg-slate-100 text-slate-600",
  operatorRefund: "bg-rose-100 text-rose-800",
};

const DOC_ICONS = { receipt: Receipt, contract: FileText, voucher: Ticket, info: Info };

/* ------------------------------------------------------------------ */
/* Booking building blocks                                             */
/* ------------------------------------------------------------------ */

function StepsBar({ labels, current, label }) {
  return (
    <ol aria-label={label} className="flex gap-1.5 text-xs font-semibold">
      {labels.map((l, i) => {
        const state = i < current ? "done" : i === current ? "now" : "next";
        return (
          <li key={l} aria-current={state === "now" ? "step" : undefined} className="flex min-w-0 flex-1 flex-col gap-1.5">
            <span className={`h-1.5 rounded-full ${state === "next" ? "bg-slate-200" : "bg-amber-400"}`} aria-hidden="true" />
            <span className={`truncate ${state === "next" ? "text-slate-400" : "text-sky-900"}`}>{l}</span>
          </li>
        );
      })}
    </ol>
  );
}

function BrandBadges({ t, active }) {
  return (
    <ul className="flex flex-wrap gap-1.5" aria-label={t.pay.accepted}>
      {["visa", "mastercard", "elcart"].map((b) => (
        <li
          key={b}
          className={`rounded-md border px-2 py-0.5 text-xs font-bold transition-colors ${
            active === b ? "border-amber-300 bg-amber-300 text-sky-950" : "border-white/30 text-white/90"
          }`}
        >
          {t.pay.brands[b]}
        </li>
      ))}
    </ul>
  );
}

function TourDetails({ dest, t, lang }) {
  const b = t.booking;
  return (
    <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-5">
      <section aria-labelledby="program-title" className="md:col-span-3">
        <h4 id="program-title" className="text-sm font-semibold text-sky-950">
          {b.program} · <span className="nb-num font-normal text-slate-500">{t.tours.days(dest.days)}</span>
        </h4>
        <ol className="mt-2 space-y-2">
          {dest.program[lang].map((p, i) => (
            <li key={i} className="flex gap-3 text-sm leading-relaxed text-slate-600">
              <span className="nb-num mt-0.5 grid h-6 min-w-6 shrink-0 place-items-center rounded-full bg-sky-50 px-1.5 text-xs font-bold text-sky-800" aria-hidden="true">
                {i + 1}
              </span>
              <span>
                <span className="sr-only">{b.day(i + 1)}: </span>
                {p}
              </span>
            </li>
          ))}
        </ol>
      </section>
      <section aria-labelledby="reviews-title" className="md:col-span-2">
        <h4 id="reviews-title" className="flex flex-wrap items-center gap-x-1.5 text-sm font-semibold text-sky-950">
          {b.reviews}
          <span className="nb-num flex items-center gap-1 font-normal text-slate-500">
            <Star size={12} className="fill-amber-400 text-amber-400" aria-hidden="true" />
            {dest.rating.toFixed(1)} · {b.reviewsCount(dest.reviewCount)}
          </span>
        </h4>
        <ul className="mt-2 space-y-2">
          {dest.reviews.map((r) => (
            <li key={r.name.en} className="rounded-2xl bg-slate-50 p-3 text-sm">
              <p className="flex gap-0.5" aria-label={t.tours.rating(r.stars)}>
                {Array.from({ length: 5 }, (_, i) => (
                  <Star key={i} size={11} className={i < r.stars ? "fill-amber-400 text-amber-400" : "text-slate-300"} aria-hidden="true" />
                ))}
              </p>
              <p className="mt-1 text-slate-700">“{r.text[lang]}”</p>
              <p className="mt-1 text-xs font-semibold text-slate-500">{r.name[lang]}</p>
            </li>
          ))}
        </ul>
        <p className="mt-1.5 text-xs text-amber-700">{b.sampleReviews}</p>
      </section>
    </div>
  );
}

function SeatsStatus({ left, need, alts, dateOk, t, lang, onPick, onWaitlist }) {
  const s = t.booking.seats;
  const enough = left >= need;
  const tone = !enough ? "border-rose-200 bg-rose-50 text-rose-900" : left <= 3 ? "border-amber-200 bg-amber-50 text-amber-900" : "border-emerald-200 bg-emerald-50 text-emerald-900";
  const Icon = enough ? CalendarCheck : AlertTriangle;
  return (
    <section id="book-seats" tabIndex={-1} aria-labelledby="seats-title" className={`mt-4 rounded-2xl border p-4 outline-none ${tone}`}>
      <h4 id="seats-title" className="sr-only">
        {s.title}
      </h4>
      <p className="flex items-start gap-2 text-sm font-semibold" aria-live="polite">
        <Icon size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
        {!dateOk ? s.title : left === 0 ? s.none : !enough ? s.short(left, need) : left <= 3 ? s.few(left) : s.ok(left)}
      </p>
      {dateOk && !enough && (
        <div className="mt-3">
          {alts.length ? (
            <>
              <p className="text-sm">{s.alts}</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {alts.map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => onPick(d)}
                    className="nb-press rounded-full border border-rose-200 bg-white px-3 py-1.5 text-sm font-semibold text-sky-900 hover:border-sky-300"
                  >
                    {formatDate(d, lang)}
                  </button>
                ))}
              </div>
            </>
          ) : (
            <p className="text-sm">{s.noAlts}</p>
          )}
          <button type="button" onClick={onWaitlist} className="nb-press mt-3 flex items-center gap-1.5 text-sm font-semibold text-sky-900 underline underline-offset-2 hover:text-sky-700">
            <PhoneCall size={14} aria-hidden="true" />
            {s.waitlist}
          </button>
        </div>
      )}
    </section>
  );
}

function OrderFacts({ order, t, lang }) {
  const b = t.booking;
  const dest = destById(order.destId);
  const balance = order.total - order.paid;
  const items = [
    [b.ref, <span className="nb-display tracking-wider text-sky-950">{order.ref}</span>],
    [b.trip, dest.name[lang]],
    [b.when, formatDate(order.date, lang)],
    [b.who, order.travelers],
    [b.methodLabel, t.orders.methods[order.method]],
    [b.status, t.orders.statuses[order.status]],
    [b.total, formatUsd(order.total, lang)],
    [b.paid, formatUsd(order.paid, lang)],
  ];
  if (order.status === "deposit" && balance > 0) items.push([b.balance, `${formatUsd(balance, lang)} ${b.balanceBy(formatDate(shiftIso(order.date, -BALANCE_DUE_DAYS), lang))}`]);
  return (
    <dl className="nb-num grid grid-cols-2 gap-x-6 gap-y-4 rounded-2xl border border-slate-200 p-5 text-sm sm:grid-cols-3">
      {items.map(([k, v]) => (
        <div key={k}>
          <dt className="text-slate-500">{k}</dt>
          <dd className="mt-0.5 font-semibold text-slate-900">{v}</dd>
        </div>
      ))}
    </dl>
  );
}

function DocumentList({ order, t, lang }) {
  const [open, setOpen] = useState(null);
  const uid = useId();
  const dc = t.docs;
  const kinds = orderDocs(order);
  if (!kinds.length) return null;
  return (
    <section aria-labelledby={`${uid}-title`} className="mt-5">
      <h4 id={`${uid}-title`} className="text-sm font-semibold text-sky-950">
        {dc.title}
      </h4>
      <ul className="mt-2 divide-y divide-slate-100 rounded-2xl border border-slate-200">
        {kinds.map((k) => {
          const Icon = DOC_ICONS[k];
          const isOpen = open === k;
          return (
            <li key={k} className="p-3">
              <div className="flex items-center gap-3">
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-sky-50 text-sky-800">
                  <Icon size={16} aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1 text-sm font-semibold text-slate-800">{dc.names[k]}</span>
                <button
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={`${uid}-${k}`}
                  onClick={() => setOpen(isOpen ? null : k)}
                  className="nb-press rounded-full px-3 py-1.5 text-sm font-semibold text-sky-900 hover:bg-sky-50"
                >
                  {isOpen ? dc.hide : dc.view}
                </button>
                <button
                  type="button"
                  onClick={() => downloadText(`${order.ref}-${dc.files[k]}.txt`, buildDoc(k, order, t, lang))}
                  aria-label={`${dc.download}: ${dc.names[k]}`}
                  className="nb-press grid h-8 w-8 place-items-center rounded-full text-sky-900 hover:bg-sky-50"
                >
                  <Download size={16} aria-hidden="true" />
                </button>
              </div>
              {isOpen && (
                <pre id={`${uid}-${k}`} className="nb-rise mt-3 max-h-64 overflow-auto whitespace-pre-wrap rounded-xl bg-slate-50 p-3 text-xs leading-relaxed text-slate-700">
                  {buildDoc(k, order, t, lang)}
                </pre>
              )}
            </li>
          );
        })}
      </ul>
      {order.status === "deposit" && <p className="mt-2 text-xs text-slate-500">{t.orders.voucherLater}</p>}
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Card payment: card form, 3-D Secure, processing                     */
/* ------------------------------------------------------------------ */

function PaymentFlow({ t, lang, amount, kind, holdUntil, onFailed, onResult, onBack, onManager }) {
  const p = t.pay;
  const uid = useId();
  const [phase, setPhase] = useState("card");
  const [card, setCard] = useState({ number: "", expiry: "", cvc: "", holder: "" });
  const [errors, setErrors] = useState({});
  const [tried, setTried] = useState(false);
  const [sms, setSms] = useState("");
  const [code, setCode] = useState("");
  const [codeErr, setCodeErr] = useState(false);
  const [fail, setFail] = useState(null);
  const [progress, setProgress] = useState(0);
  const [opFailed, setOpFailed] = useState(false);
  const headRef = useRef(null);
  const timers = useRef([]);
  const cb = useRef({ onFailed, onResult });
  cb.current = { onFailed, onResult };

  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  useEffect(() => {
    if (phase !== "card" && headRef.current) headRef.current.focus();
  }, [phase]);

  const num = card.number.replace(/\D/g, "");
  const brand = cardBrand(num);
  const steps = kind === "balance" ? ["payment", "order", "notify", "docs"] : ["payment", "order", "operator", "notify", "docs"];
  const amountText = formatUsd(amount, lang);

  const setField = (patch) => {
    const next = { ...card, ...patch };
    setCard(next);
    if (tried) setErrors(validateCard(next));
  };

  const failWith = (reason) => {
    setFail(reason);
    setPhase("failed");
    cb.current.onFailed(reason);
  };

  const submitCard = (e) => {
    e.preventDefault();
    setTried(true);
    const errs = validateCard(card);
    setErrors(errs);
    const first = ["number", "expiry", "cvc", "holder"].find((k) => errs[k]);
    if (first) {
      const el = document.getElementById(`${uid}-${first}`);
      if (el) el.focus();
      return;
    }
    setSms(String(1000 + Math.floor(Math.random() * 9000)));
    setCode("");
    setCodeErr(false);
    setPhase("secure");
  };

  const run = (operatorFails) => {
    setPhase("processing");
    setOpFailed(false);
    const cardInfo = { brand, last4: num.slice(-4) };
    const ms = prefersReducedMotion() ? 200 : 750;
    const later = (fn, delay) => timers.current.push(setTimeout(fn, delay));
    const tick = (i) => {
      setProgress(i);
      if (i === steps.length) {
        later(() => cb.current.onResult({ ok: true, card: cardInfo, amount }), ms);
        return;
      }
      later(() => {
        if (steps[i] === "operator" && operatorFails) {
          setOpFailed(true);
          later(() => cb.current.onResult({ ok: false, card: cardInfo, amount }), ms * 2);
          return;
        }
        tick(i + 1);
      }, ms);
    };
    tick(0);
  };

  const submitCode = (e) => {
    e.preventDefault();
    if (!code.trim()) {
      setCodeErr(true);
      document.getElementById(`${uid}-code`).focus();
      return;
    }
    if (code.trim() !== sms) return failWith("3ds");
    const outcome = TEST_OUTCOMES[num];
    if (outcome === "declined" || outcome === "funds") return failWith(outcome);
    run(outcome === "operator" && kind !== "balance");
  };

  const err = (k) => (errors[k] ? p.errors[errors[k]] : "");
  const field = (k, label, props, span) => (
    <div className={span ? "sm:col-span-2" : ""}>
      <label htmlFor={`${uid}-${k}`} className={labelCls}>
        {label}
      </label>
      <input
        id={`${uid}-${k}`}
        value={card[k]}
        aria-invalid={!!errors[k]}
        aria-describedby={errors[k] ? `${uid}-${k}-err` : undefined}
        aria-required="true"
        className={`${inputCls} nb-num ${borderFor(errors[k])}`}
        {...props}
      />
      <FieldError id={`${uid}-${k}-err`} message={err(k)} />
    </div>
  );

  if (phase === "secure") {
    return (
      <form onSubmit={submitCode} noValidate className="nb-rise mx-auto max-w-md rounded-3xl border border-slate-200 p-5 shadow-sm sm:p-6">
        <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-3">
          <span className="flex items-center gap-2 text-sm font-semibold text-slate-700">
            <Lock size={15} aria-hidden="true" />
            {p.secureBank}
          </span>
          <span className="rounded-md bg-sky-950 px-2 py-0.5 text-xs font-bold text-white">{p.brands[brand]}</span>
        </div>
        <h3 ref={headRef} tabIndex={-1} className="nb-display mt-4 text-lg font-semibold text-sky-950 outline-none">
          {p.secureTitle}
        </h3>
        <p className="mt-2 text-sm text-slate-600">{p.secureBody(amountText, num.slice(-4))}</p>
        <p className="nb-num mt-3 flex items-center gap-2 rounded-xl bg-amber-50 p-3 text-sm font-semibold text-amber-900">
          <Mail size={15} aria-hidden="true" />
          {p.secureDemo(sms)}
        </p>
        <div className="mt-4">
          <label htmlFor={`${uid}-code`} className={labelCls}>
            {p.code}
          </label>
          <input
            id={`${uid}-code`}
            data-autofocus
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={4}
            value={code}
            onChange={(e) => {
              setCode(e.target.value.replace(/\D/g, ""));
              setCodeErr(false);
            }}
            aria-invalid={codeErr}
            aria-describedby={codeErr ? `${uid}-code-err` : undefined}
            className={`${inputCls} nb-num tracking-widest ${borderFor(codeErr)}`}
          />
          <FieldError id={`${uid}-code-err`} message={codeErr ? p.codeErr : ""} />
        </div>
        <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={() => failWith("cancelled")}
            className="nb-press rounded-full border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            {p.cancelPay}
          </button>
          <button type="submit" className="nb-press rounded-full bg-sky-800 px-6 py-3 text-sm font-semibold text-white hover:bg-sky-900">
            {p.confirm}
          </button>
        </div>
      </form>
    );
  }

  if (phase === "processing") {
    return (
      <div className="nb-rise">
        <h3 ref={headRef} tabIndex={-1} className="nb-display text-lg font-semibold text-sky-950 outline-none">
          {p.processing}
        </h3>
        <ol className="mt-4 space-y-3" aria-live="polite">
          {steps.map((s, i) => {
            const failed = opFailed && s === "operator";
            const state = failed ? "failed" : i < progress ? "done" : i === progress && !opFailed ? "now" : "next";
            return (
              <li key={s} className={`flex items-center gap-3 text-sm ${state === "next" ? "text-slate-400" : "text-slate-800"}`}>
                <span className="grid h-7 w-7 shrink-0 place-items-center">
                  {state === "done" && <CheckCircle2 size={20} className="text-emerald-600" aria-hidden="true" />}
                  {state === "now" && <Loader2 size={20} className="nb-spin text-sky-700" aria-hidden="true" />}
                  {state === "failed" && <XCircle size={20} className="text-rose-600" aria-hidden="true" />}
                  {state === "next" && <span className="h-2 w-2 rounded-full bg-slate-300" aria-hidden="true" />}
                </span>
                <span className={state === "failed" ? "font-semibold text-rose-700" : ""}>{failed ? p.opDeclined : p.steps[s]}</span>
              </li>
            );
          })}
        </ol>
      </div>
    );
  }

  if (phase === "failed") {
    return (
      <div className="nb-rise">
        <div className="flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4">
          <XCircle size={22} className="mt-0.5 shrink-0 text-rose-600" aria-hidden="true" />
          <div role="alert">
            <h3 ref={headRef} tabIndex={-1} className="nb-display text-lg font-semibold text-rose-900 outline-none">
              {p.failTitle}
            </h3>
            <p className="mt-1 text-sm font-medium text-rose-900">{p.fail[fail]}</p>
            <p className="mt-1 text-sm text-rose-900/80">{kind === "balance" ? p.failBodyBalance : p.failBody(formatTime(holdUntil, lang))}</p>
          </div>
        </div>
        <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:justify-end">
          {onManager && (
            <button
              type="button"
              onClick={onManager}
              className="nb-press flex items-center justify-center gap-1.5 rounded-full border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              <PhoneCall size={15} aria-hidden="true" />
              {p.manager}
            </button>
          )}
          {onBack && (
            <button type="button" onClick={onBack} className="nb-press rounded-full border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50">
              {p.otherMethod}
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setTried(false);
              setErrors({});
              setPhase("card");
            }}
            className="nb-press flex items-center justify-center gap-1.5 rounded-full bg-sky-800 px-6 py-3 text-sm font-semibold text-white hover:bg-sky-900"
          >
            <RefreshCw size={15} aria-hidden="true" />
            {p.retry}
          </button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={submitCard} noValidate className="nb-rise">
      <h3 ref={headRef} tabIndex={-1} className="sr-only">
        {p.title}
      </h3>
      <div className="flex flex-wrap items-end justify-between gap-3 rounded-2xl bg-sky-950 p-4 text-white">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-sky-200">{p.amount}</p>
          <p className="nb-display nb-num mt-1 text-2xl font-semibold">{amountText}</p>
        </div>
        <BrandBadges t={t} active={brand} />
      </div>
      {kind !== "balance" && holdUntil > 0 && (
        <p className="mt-3 flex items-center gap-2 text-sm text-amber-800">
          <Hourglass size={15} aria-hidden="true" />
          {p.holdUntil(formatTime(holdUntil, lang))}
        </p>
      )}
      <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
        {field(
          "number",
          p.number,
          {
            "data-autofocus": true,
            inputMode: "numeric",
            autoComplete: "cc-number",
            placeholder: "0000 0000 0000 0000",
            onChange: (e) => setField({ number: formatCardNumber(e.target.value.replace(/\D/g, "").slice(0, 16)) }),
          },
          true
        )}
        {field("expiry", p.expiry, {
          inputMode: "numeric",
          autoComplete: "cc-exp",
          placeholder: p.expiryPh,
          onChange: (e) => {
            const d = e.target.value.replace(/\D/g, "").slice(0, 4);
            setField({ expiry: d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d });
          },
        })}
        {field("cvc", p.cvc, {
          inputMode: "numeric",
          autoComplete: "cc-csc",
          placeholder: "123",
          onChange: (e) => setField({ cvc: e.target.value.replace(/\D/g, "").slice(0, 3) }),
        })}
        {field(
          "holder",
          p.holder,
          {
            autoComplete: "cc-name",
            placeholder: p.holderPh,
            onChange: (e) => setField({ holder: e.target.value.toUpperCase() }),
          },
          true
        )}
      </div>
      <p className="mt-4 flex items-start gap-2 text-xs leading-relaxed text-slate-500">
        <Lock size={14} className="mt-0.5 shrink-0" aria-hidden="true" />
        {p.secure}
      </p>
      <details className="mt-4 rounded-2xl border border-dashed border-slate-300 p-4 text-sm">
        <summary className="cursor-pointer font-semibold text-sky-900">{p.testTitle}</summary>
        <ul className="mt-3 space-y-1.5">
          {p.test.map(([n, label]) => (
            <li key={n} className="flex flex-wrap items-center justify-between gap-x-3">
              <button
                type="button"
                onClick={() => setField({ number: n })}
                className="nb-num rounded-md px-1 font-mono text-sky-900 underline-offset-2 hover:underline"
              >
                {n}
              </button>
              <span className="text-slate-500">{label}</span>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-xs text-slate-500">{p.testNote}</p>
      </details>
      <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        {onBack && (
          <button type="button" onClick={onBack} className="nb-press rounded-full border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50">
            {p.back}
          </button>
        )}
        <button
          type="submit"
          className="nb-press flex items-center justify-center gap-2 rounded-full bg-sky-800 px-6 py-3 text-sm font-semibold text-white shadow-md shadow-sky-900/20 hover:bg-sky-900"
        >
          <CreditCard size={16} aria-hidden="true" />
          {p.submit(amountText)}
        </button>
      </div>
    </form>
  );
}

/* ------------------------------------------------------------------ */
/* Booking modal: tour → contacts → payment method → card → result     */
/* ------------------------------------------------------------------ */

function validateTour(f, today, enough) {
  const e = {};
  if (!f.date) e.date = "dateRequired";
  else if (f.date < today) e.date = "datePast";
  else if (!enough) e.seats = "seats";
  return e;
}

function validateContacts(f) {
  const e = {};
  if (!f.name.trim()) e.name = "nameRequired";
  if (!f.email.trim()) e.email = "emailRequired";
  else if (!EMAIL_RE.test(f.email.trim())) e.email = "emailInvalid";
  const digits = f.phone.replace(/\D/g, "");
  if (!f.phone.trim()) e.phone = "phoneRequired";
  else if (digits.length < 9 || digits.length > 15 || /[^\d\s()+-]/.test(f.phone)) e.phone = "phoneInvalid";
  if (!f.agree) e.agree = "agree";
  return e;
}

function makeRef() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let s = "";
  for (let i = 0; i < 6; i++) s += chars[Math.floor(Math.random() * chars.length)];
  return `NB-${s}`;
}

const STEP_INDEX = { tour: 0, contacts: 1, method: 2, pay: 2, done: 3, opfail: 3 };
const FIELD_ORDER = ["date", "seats", "name", "email", "phone", "agree"];

function BookingModal({ dest, t, lang, user, orders, source, onSave, onClose, onOpenOrders }) {
  const today = isoDate(new Date());
  const [step, setStep] = useState("tour");
  const [form, setForm] = useState({
    date: isoDate(addDays(14)),
    travelers: 2,
    name: user ? user.name : "",
    email: user && user.email ? user.email : "",
    phone: "",
    source: source || "",
    agree: false,
    method: "full",
  });
  const [waitlist, setWaitlist] = useState(false);
  const [errors, setErrors] = useState({});
  const [tried, setTried] = useState(false);
  const [order, setOrder] = useState(null);
  const orderRef = useRef(null);
  const headRef = useRef(null);
  const firstRender = useRef(true);
  const b = t.booking;

  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    if (headRef.current) headRef.current.focus();
  }, [step]);

  const exceptRef = order ? order.ref : null;
  const dateOk = !!form.date && form.date >= today;
  const left = dateOk ? seatsLeft(dest, form.date, orders, exceptRef) : 0;
  const enough = left >= form.travelers;
  const alts = useMemo(
    () => (dateOk && !enough ? nearestDates(dest, form.date, form.travelers, orders, exceptRef, today) : []),
    [dest, dateOk, enough, form.date, form.travelers, orders, exceptRef, today]
  );
  const total = dest.price * form.travelers;
  const canDeposit = dateOk && depositAllowed(form.date);
  const method = form.method === "deposit" && !canDeposit ? "full" : form.method;
  const payNow = dueNow(total, method);
  const balanceDate = dateOk ? formatDate(shiftIso(form.date, -BALANCE_DUE_DAYS), lang) : "";

  const validate = (f) => {
    if (step === "tour") return validateTour(f, today, seatsLeft(dest, f.date, orders, exceptRef) >= f.travelers);
    if (step === "contacts") return validateContacts(f);
    return {};
  };

  const update = (patch) => {
    const next = { ...form, ...patch };
    setForm(next);
    if (tried) setErrors(validate(next));
  };

  const go = (s) => {
    setTried(false);
    setErrors({});
    setStep(s);
  };

  const check = () => {
    setTried(true);
    const errs = validate(form);
    setErrors(errs);
    const first = FIELD_ORDER.find((k) => errs[k]);
    if (first) {
      const el = document.getElementById(`book-${first}`);
      if (el) el.focus();
      return false;
    }
    return true;
  };

  const save = (o) => {
    orderRef.current = o;
    setOrder(o);
    onSave(o);
  };

  const draft = (patch, keys) => {
    const prev = orderRef.current;
    const base = prev || { ref: makeRef(), destId: dest.id, createdAt: Date.now(), paid: 0, refund: 0, card: null, history: [] };
    const fields = {
      date: form.date,
      travelers: form.travelers,
      name: form.name.trim(),
      email: form.email.trim(),
      phone: form.phone.trim(),
      source: form.source || "other",
      method,
      total,
    };
    return withEvents({ ...base, ...fields }, patch, prev ? keys : ["created", ...keys]);
  };

  const sendToManager = (wl) => {
    save(draft({ method: "manager", status: wl ? "waitlist" : "manager", holdUntil: 0 }, [wl ? "waitlist" : "managerRequest"]));
    go("done");
  };

  const submit = (e) => {
    e.preventDefault();
    if (step === "tour") {
      if (check()) {
        setWaitlist(false);
        go("contacts");
      }
    } else if (step === "contacts") {
      if (check()) {
        if (waitlist) sendToManager(true);
        else go("method");
      }
    } else if (step === "method") {
      if (method === "manager") sendToManager(false);
      else {
        save(draft({ status: "awaiting", holdUntil: Date.now() + HOLD_MS }, ["held"]));
        go("pay");
      }
    }
  };

  const onPayResult = (res) => {
    save(applyPayment(orderRef.current, "initial", res));
    setStep(res.ok ? "done" : "opfail");
  };

  const err = (k) => (errors[k] ? b.errors[errors[k]] : "");
  const hasErrors = tried && Object.keys(errors).length > 0;
  const heading = (text) => (
    <h3 ref={headRef} tabIndex={-1} className="nb-display text-lg font-semibold text-sky-950 outline-none">
      {text}
    </h3>
  );
  const doneCopy =
    order &&
    {
      paid: [b.paidTitle, b.paidBody(order.name, order.email)],
      deposit: [b.depositTitle, b.depositBody(order.name, formatUsd(order.total - order.paid, lang), formatDate(shiftIso(order.date, -BALANCE_DUE_DAYS), lang))],
      manager: [b.managerTitle, b.managerBody(order.name)],
      waitlist: [b.waitlistTitle, b.waitlistBody(order.name)],
    }[order.status];

  const methodCard = (id, Icon, title, body, disabled) => {
    const active = method === id;
    return (
      <label
        key={id}
        className={`flex gap-3 rounded-2xl border p-4 transition-colors ${
          disabled ? "cursor-not-allowed border-slate-200 opacity-60" : active ? "cursor-pointer border-sky-600 bg-sky-50 ring-1 ring-sky-600" : "cursor-pointer border-slate-200 hover:border-sky-300"
        }`}
      >
        <input
          type="radio"
          name="book-method"
          value={id}
          checked={active}
          disabled={disabled}
          onChange={() => update({ method: id })}
          className="mt-1 h-4 w-4 shrink-0 accent-sky-700"
        />
        <span className="flex-1">
          <span className="flex items-center gap-2 font-semibold text-sky-950">
            <Icon size={16} className="text-amber-600" aria-hidden="true" />
            {title}
          </span>
          <span className="mt-1 block text-sm text-slate-600">{body}</span>
        </span>
      </label>
    );
  };

  return (
    <Modal open onClose={onClose} labelledBy="booking-title" size="max-w-3xl">
      <div className="relative h-32 overflow-hidden rounded-t-3xl sm:h-40">
        <Scene variant={dest.scene} w={600} h={260} className="h-full w-full" />
        <div className="absolute inset-0 bg-gradient-to-t from-sky-950/85 via-sky-950/30 to-transparent" aria-hidden="true" />
        <button
          type="button"
          onClick={onClose}
          aria-label={b.close}
          className="nb-press absolute right-3 top-3 grid h-10 w-10 place-items-center rounded-full bg-white/90 text-sky-950 shadow hover:bg-white"
        >
          <X size={20} aria-hidden="true" />
        </button>
        <div className="absolute bottom-4 left-5 right-16">
          <p className="text-xs font-semibold uppercase tracking-wider text-amber-300">{order && step !== "pay" && step !== "method" ? t.orders.statuses[order.status] : b.title}</p>
          <h2 id="booking-title" className="nb-display mt-1 text-xl font-semibold text-white sm:text-2xl">
            {dest.name[lang]}
          </h2>
        </div>
      </div>

      <div className="px-5 pt-5 sm:px-7">
        <StepsBar labels={b.steps} current={STEP_INDEX[step]} label={b.stepsLabel} />
      </div>

      {step === "pay" && (
        <div className="p-5 sm:p-7">
          <PaymentFlow
            t={t}
            lang={lang}
            amount={payNow}
            kind="initial"
            holdUntil={order.holdUntil}
            onFailed={() => save(withEvents(orderRef.current, {}, ["payFailed"]))}
            onResult={onPayResult}
            onBack={() => go("method")}
            onManager={() => sendToManager(false)}
          />
        </div>
      )}

      {step === "done" && doneCopy && (
        <div className="nb-rise p-5 sm:p-7">
          <div className="flex items-start gap-3">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-emerald-50 text-emerald-600">
              {order.status === "manager" || order.status === "waitlist" ? <PhoneCall size={22} aria-hidden="true" /> : <CheckCircle2 size={24} aria-hidden="true" />}
            </span>
            <div role="status">
              {heading(doneCopy[0])}
              <p className="mt-1 text-sm text-slate-600">{doneCopy[1]}</p>
            </div>
          </div>
          <div className="mt-6">
            <OrderFacts order={order} t={t} lang={lang} />
          </div>
          <DocumentList order={order} t={t} lang={lang} />
          <p className="mt-4 flex items-start gap-2 rounded-2xl bg-amber-50 p-4 text-sm text-amber-900">
            <Info size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
            {b.sim}
          </p>
          <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button type="button" onClick={onOpenOrders} className="nb-press rounded-full border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50">
              {b.myBookings}
            </button>
            <button type="button" onClick={onClose} className="nb-press rounded-full bg-sky-800 px-6 py-3 text-sm font-semibold text-white hover:bg-sky-900">
              {b.done}
            </button>
          </div>
        </div>
      )}

      {step === "opfail" && order && (
        <div className="nb-rise p-5 sm:p-7">
          <div className="flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4">
            <Undo2 size={22} className="mt-0.5 shrink-0 text-rose-600" aria-hidden="true" />
            <div role="alert">
              {heading(b.opFailTitle)}
              <p className="mt-1 text-sm text-rose-900">{b.opFailBody(formatUsd(order.refund, lang), order.card.last4)}</p>
            </div>
          </div>
          <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button type="button" onClick={onClose} className="nb-press rounded-full border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50">
              {b.close}
            </button>
            <button
              type="button"
              onClick={() => {
                orderRef.current = null;
                setOrder(null);
                go("tour");
              }}
              className="nb-press rounded-full bg-sky-800 px-6 py-3 text-sm font-semibold text-white hover:bg-sky-900"
            >
              {b.otherDate}
            </button>
          </div>
        </div>
      )}

      {(step === "tour" || step === "contacts" || step === "method") && (
        <form onSubmit={submit} noValidate className="p-5 sm:p-7">
          {step === "tour" && (
            <>
              <p className="text-sm leading-relaxed text-slate-600">{dest.summary[lang]}</p>
              <p className="nb-num mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs font-medium text-slate-500">
                <span className="flex items-center gap-1">
                  <MapPin size={13} aria-hidden="true" />
                  {dest.region[lang]}
                </span>
                <span className="flex items-center gap-1">
                  <Mountain size={13} aria-hidden="true" />
                  {formatNumber(dest.altitude, lang)} {t.tours.m}
                </span>
                <span className="flex items-center gap-1">
                  <Users size={13} aria-hidden="true" />
                  {b.seats.group(dest.capacity)}
                </span>
              </p>
              <TourDetails dest={dest} t={t} lang={lang} />

              <div className="mt-6 grid grid-cols-1 gap-4 border-t border-slate-100 pt-6 sm:grid-cols-2">
                <div>
                  <label htmlFor="book-date" className={labelCls}>
                    {b.date}
                  </label>
                  <input
                    id="book-date"
                    type="date"
                    min={today}
                    value={form.date}
                    onChange={(e) => update({ date: e.target.value })}
                    aria-invalid={!!errors.date}
                    aria-describedby={errors.date ? "book-date-err" : undefined}
                    aria-required="true"
                    className={`${inputCls} ${borderFor(errors.date)}`}
                  />
                  <FieldError id="book-date-err" message={err("date")} />
                </div>
                <div>
                  <span id="book-travelers-label" className={labelCls}>
                    {b.travelers}
                  </span>
                  <div role="group" aria-labelledby="book-travelers-label">
                    <Stepper
                      id="book-travelers"
                      value={form.travelers}
                      min={1}
                      max={dest.capacity}
                      onChange={(v) => update({ travelers: v })}
                      lessLabel={b.less}
                      moreLabel={b.more}
                    />
                  </div>
                </div>
              </div>
              <SeatsStatus
                left={left}
                need={form.travelers}
                alts={alts}
                dateOk={dateOk}
                t={t}
                lang={lang}
                onPick={(d) => update({ date: d })}
                onWaitlist={() => {
                  setWaitlist(true);
                  go("contacts");
                }}
              />
              <FieldError id="book-seats-err" message={err("seats")} />

              <section aria-labelledby="estimate-title" className="mt-4 rounded-2xl border border-amber-200 bg-amber-50/70 p-5">
                <div className="flex items-center justify-between gap-3">
                  <h4 id="estimate-title" className="text-sm font-semibold text-sky-950">
                    {b.estimate}
                  </h4>
                  <span className="rounded-full bg-amber-200/70 px-2.5 py-0.5 text-xs font-semibold text-amber-900">{b.sampleTag}</span>
                </div>
                <div className="nb-num mt-3 flex items-center justify-between text-sm text-slate-700">
                  <span>{b.line(formatUsd(dest.price, lang), form.travelers)}</span>
                  <span>{formatUsd(total, lang)}</span>
                </div>
                <div className="mt-3 flex items-center justify-between border-t border-amber-200 pt-3">
                  <span className="text-sm font-semibold text-sky-950">{b.total}</span>
                  <span className="nb-num nb-display text-xl font-semibold text-sky-950" aria-live="polite">
                    {formatUsd(total, lang)}
                  </span>
                </div>
                <p className="mt-2 text-xs text-amber-900/80">{b.sampleNote}</p>
              </section>
            </>
          )}

          {step === "contacts" && (
            <>
              {heading(b.steps[1])}
              {waitlist && (
                <p className="mt-3 flex items-start gap-2 rounded-2xl bg-violet-50 p-3.5 text-sm text-violet-900">
                  <Info size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
                  {b.waitlistNote}
                </p>
              )}
              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label htmlFor="book-name" className={labelCls}>
                    {b.name}
                  </label>
                  <input
                    id="book-name"
                    type="text"
                    autoComplete="name"
                    placeholder={b.namePh}
                    value={form.name}
                    onChange={(e) => update({ name: e.target.value })}
                    aria-invalid={!!errors.name}
                    aria-describedby={errors.name ? "book-name-err" : undefined}
                    aria-required="true"
                    className={`${inputCls} ${borderFor(errors.name)}`}
                  />
                  <FieldError id="book-name-err" message={err("name")} />
                </div>
                <div>
                  <label htmlFor="book-email" className={labelCls}>
                    {b.email}
                  </label>
                  <input
                    id="book-email"
                    type="email"
                    autoComplete="email"
                    placeholder={b.emailPh}
                    value={form.email}
                    onChange={(e) => update({ email: e.target.value })}
                    aria-invalid={!!errors.email}
                    aria-describedby={errors.email ? "book-email-err" : undefined}
                    aria-required="true"
                    className={`${inputCls} ${borderFor(errors.email)}`}
                  />
                  <FieldError id="book-email-err" message={err("email")} />
                </div>
                <div>
                  <label htmlFor="book-phone" className={labelCls}>
                    {b.phone}
                  </label>
                  <input
                    id="book-phone"
                    type="tel"
                    autoComplete="tel"
                    placeholder={b.phonePh}
                    value={form.phone}
                    onChange={(e) => update({ phone: e.target.value })}
                    aria-invalid={!!errors.phone}
                    aria-describedby={errors.phone ? "book-phone-err" : "book-phone-hint"}
                    aria-required="true"
                    className={`${inputCls} ${borderFor(errors.phone)}`}
                  />
                  {errors.phone ? (
                    <FieldError id="book-phone-err" message={err("phone")} />
                  ) : (
                    <p id="book-phone-hint" className="mt-1.5 text-xs text-slate-500">
                      {b.phoneHint}
                    </p>
                  )}
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="book-source" className={labelCls}>
                    {b.source}
                  </label>
                  <select
                    id="book-source"
                    value={form.source}
                    onChange={(e) => update({ source: e.target.value })}
                    aria-describedby={source ? "book-source-hint" : undefined}
                    className={`${inputCls} ${borderFor(false)}`}
                  >
                    <option value="">{b.sourcePh}</option>
                    {SOURCES.map((s) => (
                      <option key={s} value={s}>
                        {b.sources[s]}
                      </option>
                    ))}
                  </select>
                  {source && (
                    <p id="book-source-hint" className="mt-1.5 text-xs text-slate-500">
                      {b.sourceAuto}
                    </p>
                  )}
                </div>
                <div className="sm:col-span-2">
                  <label className="flex cursor-pointer items-start gap-3 text-sm text-slate-700">
                    <input
                      id="book-agree"
                      type="checkbox"
                      checked={form.agree}
                      onChange={(e) => update({ agree: e.target.checked })}
                      aria-invalid={!!errors.agree}
                      aria-describedby={errors.agree ? "book-agree-err" : undefined}
                      className="mt-0.5 h-4 w-4 shrink-0 accent-sky-700"
                    />
                    {b.agree}
                  </label>
                  <FieldError id="book-agree-err" message={err("agree")} />
                </div>
              </div>
            </>
          )}

          {step === "method" && (
            <>
              {heading(b.method)}
              <fieldset className="mt-4">
                <legend className="sr-only">{b.method}</legend>
                <div className="grid grid-cols-1 gap-3">
                  {methodCard("full", CreditCard, b.methods.full.title, b.methods.full.body, false)}
                  {methodCard("deposit", Wallet, b.methods.deposit.title, canDeposit ? b.methods.deposit.body(balanceDate) : b.methods.deposit.off, !canDeposit)}
                  {methodCard("manager", PhoneCall, b.methods.manager.title, b.methods.manager.body, false)}
                </div>
              </fieldset>
              <dl className="nb-num mt-5 space-y-2 rounded-2xl border border-amber-200 bg-amber-50/70 p-5 text-sm">
                <div className="flex justify-between gap-3 text-slate-700">
                  <dt>{b.total}</dt>
                  <dd>{formatUsd(total, lang)}</dd>
                </div>
                {method === "deposit" && (
                  <div className="flex justify-between gap-3 text-slate-700">
                    <dt>{b.balance}</dt>
                    <dd>
                      {formatUsd(total - payNow, lang)} {b.balanceBy(balanceDate)}
                    </dd>
                  </div>
                )}
                <div className="flex items-center justify-between gap-3 border-t border-amber-200 pt-2">
                  <dt className="font-semibold text-sky-950">{b.dueNow}</dt>
                  <dd className="nb-display text-xl font-semibold text-sky-950" aria-live="polite">
                    {formatUsd(payNow, lang)}
                  </dd>
                </div>
              </dl>
              {method !== "manager" && (
                <p className="mt-3 flex items-center gap-2 text-sm text-slate-600">
                  <Hourglass size={15} className="text-amber-600" aria-hidden="true" />
                  {b.hold}
                </p>
              )}
            </>
          )}

          {hasErrors && (
            <p className="mt-4 flex items-center gap-2 text-sm font-medium text-rose-700" role="alert">
              <AlertTriangle size={15} aria-hidden="true" />
              {b.fix}
            </p>
          )}

          <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={step === "tour" ? onClose : () => go(step === "method" ? "contacts" : "tour")}
              className="nb-press rounded-full border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              {step === "tour" ? b.cancel : b.back}
            </button>
            <button type="submit" className="nb-press flex items-center justify-center gap-2 rounded-full bg-sky-800 px-6 py-3 text-sm font-semibold text-white shadow-md shadow-sky-900/20 hover:bg-sky-900">
              {step === "method" ? (method === "manager" ? b.sendRequest : b.toPayment(formatUsd(payNow, lang))) : step === "contacts" && waitlist ? b.sendRequest : b.next}
              <ArrowRight size={16} aria-hidden="true" />
            </button>
          </div>
          <p className="mt-4 text-center text-xs text-slate-500 sm:text-right">{b.sim}</p>
        </form>
      )}
    </Modal>
  );
}

/* ------------------------------------------------------------------ */
/* Paying later and cancelling, from My bookings                       */
/* ------------------------------------------------------------------ */

function SmallModalHeader({ id, title, sub, onClose, closeLabel }) {
  return (
    <div className="flex items-start justify-between gap-4">
      <div>
        <h2 id={id} className="nb-display text-xl font-semibold text-sky-950">
          {title}
        </h2>
        {sub && <p className="mt-1 text-sm text-slate-500">{sub}</p>}
      </div>
      <button type="button" onClick={onClose} aria-label={closeLabel} className="nb-press grid h-9 w-9 shrink-0 place-items-center rounded-full text-slate-500 hover:bg-slate-100">
        <X size={18} aria-hidden="true" />
      </button>
    </div>
  );
}

function PayModal({ order, t, lang, onSave, onClose }) {
  const kind = order.status === "deposit" ? "balance" : "initial";
  const amount = kind === "balance" ? order.total - order.paid : dueNow(order.total, order.method);
  const [cur, setCur] = useState(order);
  const [result, setResult] = useState(null);
  const curRef = useRef(order);
  const doneRef = useRef(null);
  const dest = destById(order.destId);
  const o = t.orders;

  useEffect(() => {
    if (result && doneRef.current) doneRef.current.focus();
  }, [result]);

  const save = (next) => {
    curRef.current = next;
    setCur(next);
    onSave(next);
  };

  return (
    <Modal open onClose={onClose} labelledBy="pay-title" size="max-w-xl">
      <div className="p-5 sm:p-7">
        <SmallModalHeader
          id="pay-title"
          title={kind === "balance" ? o.payBalanceTitle : o.payTitle}
          sub={`${order.ref} · ${dest.name[lang]} · ${formatDate(order.date, lang)}`}
          onClose={onClose}
          closeLabel={t.booking.close}
        />
        <div className="mt-5">
          {result ? (
            <div className="nb-rise">
              <p className={`flex items-start gap-2 rounded-2xl p-4 text-sm ${result === "ok" ? "bg-emerald-50 text-emerald-900" : "bg-rose-50 text-rose-900"}`} role="status">
                {result === "ok" ? <CheckCircle2 size={18} className="mt-0.5 shrink-0" aria-hidden="true" /> : <Undo2 size={18} className="mt-0.5 shrink-0" aria-hidden="true" />}
                {result === "ok"
                  ? o.paidOk
                  : result === "manager"
                  ? o.managerNote
                  : t.booking.opFailBody(formatUsd(cur.refund, lang), cur.card.last4)}
              </p>
              <DocumentList order={cur} t={t} lang={lang} />
              <div className="mt-6 flex justify-end">
                <button ref={doneRef} type="button" onClick={onClose} className="nb-press rounded-full bg-sky-800 px-6 py-3 text-sm font-semibold text-white hover:bg-sky-900">
                  {t.booking.done}
                </button>
              </div>
            </div>
          ) : (
            <PaymentFlow
              t={t}
              lang={lang}
              amount={amount}
              kind={kind}
              holdUntil={order.holdUntil}
              onFailed={() => save(withEvents(curRef.current, {}, ["payFailed"]))}
              onResult={(res) => {
                save(applyPayment(curRef.current, kind, res));
                setResult(res.ok ? "ok" : "operator");
              }}
              onManager={
                kind === "initial"
                  ? () => {
                      save(withEvents(curRef.current, { method: "manager", status: "manager", holdUntil: 0 }, ["managerRequest"]));
                      setResult("manager");
                    }
                  : undefined
              }
            />
          )}
        </div>
      </div>
    </Modal>
  );
}

function CancelModal({ order, t, lang, onConfirm, onClose }) {
  const c = t.cancel;
  const terms = cancelTerms(order);
  const dest = destById(order.destId);
  const activeRule = terms.days >= 14 ? 0 : terms.days >= 7 ? 1 : 2;
  const paid = order.paid > 0;

  const confirm = () => {
    onConfirm(withEvents(order, { status: "cancelled", refund: terms.refund, holdUntil: 0 }, terms.refund > 0 ? ["cancelled", "refund"] : ["cancelled"]));
  };

  return (
    <Modal open onClose={onClose} labelledBy="cancel-title" size="max-w-lg">
      <div className="p-5 sm:p-7">
        <SmallModalHeader
          id="cancel-title"
          title={c.title}
          sub={`${order.ref} · ${dest.name[lang]} · ${c.daysLeft(Math.max(0, terms.days))}`}
          onClose={onClose}
          closeLabel={t.booking.close}
        />
        {paid ? (
          <>
            <h3 className="mt-5 text-sm font-semibold text-sky-950">{c.policy}</h3>
            <ul className="mt-2 space-y-1.5 text-sm">
              {c.rules.map(([when, what], i) => (
                <li
                  key={when}
                  aria-current={i === activeRule ? "true" : undefined}
                  className={`flex justify-between gap-3 rounded-xl px-3 py-2 ${i === activeRule ? "bg-amber-50 font-semibold text-amber-900 ring-1 ring-amber-300" : "text-slate-600"}`}
                >
                  <span>{when}</span>
                  <span className="text-right">{what}</span>
                </li>
              ))}
            </ul>
            <dl className="nb-num mt-5 space-y-2 rounded-2xl border border-slate-200 p-4 text-sm">
              <div className="flex justify-between">
                <dt className="text-slate-500">{c.paid}</dt>
                <dd>{formatUsd(order.paid, lang)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">{c.penalty}</dt>
                <dd>{formatUsd(terms.penalty, lang)}</dd>
              </div>
              <div className="flex justify-between border-t border-slate-100 pt-2 font-semibold text-sky-950">
                <dt>{c.refund}</dt>
                <dd>{formatUsd(terms.refund, lang)}</dd>
              </div>
            </dl>
            {terms.refund > 0 && order.card && <p className="mt-3 text-sm text-slate-600">{c.toCard(order.card.last4)}</p>}
          </>
        ) : (
          <p className="mt-5 rounded-2xl bg-slate-50 p-4 text-sm text-slate-700">{c.nothingPaid}</p>
        )}
        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button type="button" data-autofocus onClick={onClose} className="nb-press rounded-full border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50">
            {c.keep}
          </button>
          <button type="button" onClick={confirm} className="nb-press rounded-full bg-rose-700 px-6 py-3 text-sm font-semibold text-white hover:bg-rose-800">
            {c.confirm}
          </button>
        </div>
      </div>
    </Modal>
  );
}

/* ------------------------------------------------------------------ */
/* My bookings                                                         */
/* ------------------------------------------------------------------ */

function OrderCard({ order, t, lang, now, onPay, onCancel }) {
  const o = t.orders;
  const dest = destById(order.destId);
  const status = effectiveStatus(order, now);
  const balance = order.total - order.paid;
  const canCancel = ["awaiting", "manager", "waitlist", "deposit", "paid"].includes(status) && daysUntil(order.date) >= 0;
  let note = null;
  if (status === "awaiting") note = o.holdUntil(formatTime(order.holdUntil, lang));
  else if (status === "expired") note = o.expiredNote;
  else if (status === "deposit") note = o.balanceDue(formatUsd(balance, lang), formatDate(shiftIso(order.date, -BALANCE_DUE_DAYS), lang));
  else if (status === "manager") note = o.managerNote;
  else if (status === "waitlist") note = o.waitlistNote;
  else if (status === "cancelled" || status === "operatorRefund")
    note = order.refund > 0 && order.card ? o.refundNote(formatUsd(order.refund, lang), order.card.last4) : o.noRefund;

  return (
    <li className="nb-rise flex flex-col rounded-3xl border border-slate-200 bg-white p-5 sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="nb-num text-xs font-semibold tracking-wider text-slate-500">{order.ref}</p>
          <h3 className="nb-display mt-1 text-lg font-semibold text-sky-950">{dest.name[lang]}</h3>
          <p className="nb-num mt-0.5 text-sm text-slate-600">
            {formatDate(order.date, lang)} · {t.booking.travelersN(order.travelers)}
          </p>
        </div>
        <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${STATUS_TONE[status]}`}>{o.statuses[status]}</span>
      </div>
      <dl className="nb-num mt-4 grid grid-cols-3 gap-3 border-t border-slate-100 pt-4 text-sm">
        <div>
          <dt className="text-xs text-slate-500">{t.booking.methodLabel}</dt>
          <dd className="mt-0.5 font-semibold text-slate-800">{o.methods[order.method]}</dd>
        </div>
        <div>
          <dt className="text-xs text-slate-500">{o.total}</dt>
          <dd className="mt-0.5 font-semibold text-slate-800">{formatUsd(order.total, lang)}</dd>
        </div>
        <div>
          <dt className="text-xs text-slate-500">{o.paid}</dt>
          <dd className="mt-0.5 font-semibold text-slate-800">{formatUsd(order.paid, lang)}</dd>
        </div>
      </dl>
      {note && (
        <p className="mt-4 flex items-start gap-2 rounded-2xl bg-slate-50 p-3 text-sm text-slate-700">
          <Info size={15} className="mt-0.5 shrink-0 text-sky-700" aria-hidden="true" />
          {note}
        </p>
      )}
      <DocumentList order={order} t={t} lang={lang} />
      <details className="mt-4 text-sm">
        <summary className="cursor-pointer font-semibold text-sky-900">{o.history}</summary>
        <ol className="mt-3 space-y-2 border-l-2 border-slate-100 pl-4">
          {order.history.map((h, i) => (
            <li key={i} className="relative text-slate-700">
              <span className="absolute -left-5 top-1.5 h-2 w-2 rounded-full bg-amber-400" aria-hidden="true" />
              <span className="nb-num mr-2 text-xs text-slate-500">{formatStamp(h.at, lang)}</span>
              {o.events[h.key]}
            </li>
          ))}
        </ol>
      </details>
      {(status === "awaiting" || status === "deposit" || canCancel) && (
        <div className="mt-auto flex flex-col-reverse gap-2 pt-5 sm:flex-row sm:justify-end">
          {canCancel && (
            <button type="button" onClick={() => onCancel(order)} className="nb-press rounded-full border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50">
              {o.cancel}
            </button>
          )}
          {(status === "awaiting" || status === "deposit") && (
            <button
              type="button"
              onClick={() => onPay(order)}
              className="nb-press flex items-center justify-center gap-2 rounded-full bg-sky-800 px-5 py-2.5 text-sm font-semibold text-white hover:bg-sky-900"
            >
              <CreditCard size={15} aria-hidden="true" />
              {status === "deposit" ? o.payBalance : o.pay}
            </button>
          )}
        </div>
      )}
    </li>
  );
}

function OrdersSection({ t, lang, orders, now, onPay, onCancel }) {
  const o = t.orders;
  return (
    <section id="orders" className="scroll-mt-16 py-20 sm:py-24" aria-labelledby="orders-title">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-widest text-amber-700">{o.eyebrow}</p>
          <h2 id="orders-title" className="nb-display mt-2 text-2xl font-semibold text-sky-950 sm:text-3xl">
            {o.title}
          </h2>
          <p className="mt-3 text-base leading-relaxed text-slate-600">{o.sub}</p>
        </div>
        {orders.length === 0 ? (
          <div className="mt-10 flex flex-col items-start gap-4 rounded-3xl border border-dashed border-slate-300 p-6 sm:flex-row sm:items-center sm:justify-between">
            <p className="flex items-center gap-3 text-slate-600">
              <ClipboardList size={20} className="shrink-0 text-slate-400" aria-hidden="true" />
              {o.empty}
            </p>
            <button
              type="button"
              onClick={() => scrollToSection("tours")}
              className="nb-press shrink-0 rounded-full bg-sky-800 px-5 py-2.5 text-sm font-semibold text-white hover:bg-sky-900"
            >
              {o.browse}
            </button>
          </div>
        ) : (
          <ul className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-2">
            {orders.map((ord) => (
              <OrderCard key={ord.ref} order={ord} t={t} lang={lang} now={now} onPay={onPay} onCancel={onCancel} />
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* How booking works: journey, payment rules, flowchart                */
/* ------------------------------------------------------------------ */

const FLOW_TONES = {
  client: { fill: "#fffbeb", stroke: "#f59e0b" },
  system: { fill: "#f0f9ff", stroke: "#0369a1" },
  decision: { fill: "#ffffff", stroke: "#0c4a6e" },
  alt: { fill: "#fff1f2", stroke: "#e11d48" },
  end: { fill: "#ecfdf5", stroke: "#059669" },
  stop: { fill: "#f1f5f9", stroke: "#64748b" },
};

// Main path in the middle column; alternatives on the left (no seats, manager) and right (errors, refunds).
const FLOW_NODES = [
  { id: "start", x: 500, y: 40, w: 320, h: 52, shape: "pill", kind: "client" },
  { id: "visit", x: 500, y: 125, w: 340, h: 56, kind: "client" },
  { id: "browse", x: 500, y: 210, w: 340, h: 56, kind: "client" },
  { id: "choose", x: 500, y: 295, w: 340, h: 56, kind: "client" },
  { id: "seats", x: 500, y: 400, w: 250, h: 90, shape: "diamond", kind: "decision" },
  { id: "noSeats", x: 170, y: 400, w: 280, h: 56, kind: "alt" },
  { id: "contacts", x: 500, y: 505, w: 340, h: 56, kind: "client" },
  { id: "method", x: 500, y: 610, w: 250, h: 90, shape: "diamond", kind: "decision" },
  { id: "manager", x: 170, y: 610, w: 280, h: 72, kind: "alt" },
  { id: "card", x: 500, y: 715, w: 340, h: 56, kind: "system" },
  { id: "paid", x: 500, y: 820, w: 250, h: 90, shape: "diamond", kind: "decision" },
  { id: "payFail", x: 830, y: 820, w: 280, h: 56, kind: "alt" },
  { id: "status", x: 500, y: 925, w: 340, h: 56, kind: "system" },
  { id: "operator", x: 500, y: 1030, w: 250, h: 90, shape: "diamond", kind: "decision" },
  { id: "opFail", x: 830, y: 1030, w: 280, h: 56, kind: "alt" },
  { id: "opEnd", x: 830, y: 1125, w: 280, h: 56, shape: "pill", kind: "stop" },
  { id: "notify", x: 500, y: 1135, w: 340, h: 56, kind: "system" },
  { id: "docs", x: 500, y: 1220, w: 340, h: 56, kind: "system" },
  { id: "done", x: 500, y: 1310, w: 340, h: 60, shape: "pill", kind: "end" },
  { id: "cancel", x: 500, y: 1420, w: 250, h: 90, shape: "diamond", kind: "decision" },
  { id: "refund", x: 830, y: 1420, w: 280, h: 56, kind: "alt" },
  { id: "refundEnd", x: 830, y: 1530, w: 280, h: 56, shape: "pill", kind: "stop" },
  { id: "trip", x: 500, y: 1530, w: 300, h: 44, shape: "pill", kind: "end" },
];

const FLOW_EDGES = [
  { from: ["start", "b"], to: ["visit", "t"] },
  { from: ["visit", "b"], to: ["browse", "t"] },
  { from: ["browse", "b"], to: ["choose", "t"] },
  { from: ["choose", "b"], to: ["seats", "t"] },
  { from: ["seats", "b"], to: ["contacts", "t"], label: "yes" },
  { from: ["seats", "l"], to: ["noSeats", "r"], label: "no" },
  { from: ["noSeats", "t"], via: [[170, 295]], to: ["choose", "l"], label: "other", at: [178, 345] },
  { from: ["noSeats", "b"], to: ["manager", "t"], label: "waitlist", dashed: true },
  { from: ["contacts", "b"], to: ["method", "t"] },
  { from: ["method", "b"], to: ["card", "t"], label: "fullDeposit" },
  { from: ["method", "l"], to: ["manager", "r"], label: "manager" },
  { from: ["manager", "b"], via: [[170, 715]], to: ["card", "l"], label: "link", at: [178, 690] },
  { from: ["card", "b"], to: ["paid", "t"] },
  { from: ["paid", "b"], to: ["status", "t"], label: "yes" },
  { from: ["paid", "r"], to: ["payFail", "l"], label: "no" },
  { from: ["payFail", "t"], via: [[830, 715]], to: ["card", "r"], label: "retry", at: [838, 760] },
  { from: ["status", "b"], to: ["operator", "t"] },
  { from: ["operator", "b"], to: ["notify", "t"], label: "yes" },
  { from: ["operator", "r"], to: ["opFail", "l"], label: "no" },
  { from: ["opFail", "b"], to: ["opEnd", "t"] },
  { from: ["notify", "b"], to: ["docs", "t"] },
  { from: ["docs", "b"], to: ["done", "t"] },
  { from: ["done", "b"], to: ["cancel", "t"], label: "later", dashed: true },
  { from: ["cancel", "r"], to: ["refund", "l"], label: "yes" },
  { from: ["refund", "b"], to: ["refundEnd", "t"] },
  { from: ["cancel", "b"], to: ["trip", "t"], label: "no" },
];

function flowAnchor(id, side) {
  const n = FLOW_NODES.find((x) => x.id === id);
  if (side === "t") return [n.x, n.y - n.h / 2];
  if (side === "b") return [n.x, n.y + n.h / 2];
  if (side === "l") return [n.x - n.w / 2, n.y];
  return [n.x + n.w / 2, n.y];
}

function FlowNode({ n, lines }) {
  const tone = FLOW_TONES[n.kind];
  const top = n.y - ((lines.length - 1) * 16) / 2 + 4.5;
  return (
    <g>
      {n.shape === "diamond" ? (
        <polygon
          points={`${n.x},${n.y - n.h / 2} ${n.x + n.w / 2},${n.y} ${n.x},${n.y + n.h / 2} ${n.x - n.w / 2},${n.y}`}
          fill={tone.fill}
          stroke={tone.stroke}
          strokeWidth="1.5"
        />
      ) : (
        <rect
          x={n.x - n.w / 2}
          y={n.y - n.h / 2}
          width={n.w}
          height={n.h}
          rx={n.shape === "pill" ? n.h / 2 : 12}
          fill={tone.fill}
          stroke={tone.stroke}
          strokeWidth="1.5"
        />
      )}
      <text textAnchor="middle" fontSize="13" fill="#0f172a">
        {lines.map((l, i) => (
          <tspan key={i} x={n.x} y={top + i * 16} fontWeight={i === 0 ? 700 : 500}>
            {l}
          </tspan>
        ))}
      </text>
    </g>
  );
}

function Flowchart({ t }) {
  const p = t.process;
  return (
    <svg viewBox="0 0 1000 1580" role="img" aria-labelledby="flow-svg-title" className="mx-auto block h-auto w-full" style={{ minWidth: 760, maxWidth: 920 }}>
      <title id="flow-svg-title">{p.flowLabel}</title>
      <defs>
        <marker id="nb-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M0,0 L10,5 L0,10 z" fill="#64748b" />
        </marker>
      </defs>
      {FLOW_EDGES.map((e, i) => {
        const pts = [flowAnchor(...e.from), ...(e.via || []), flowAnchor(...e.to)];
        const [a, b] = [pts[0], pts[1]];
        let label = null;
        if (e.label) {
          const vertical = a[0] === b[0];
          const [lx, ly, anchor] = e.at
            ? [e.at[0], e.at[1], "start"]
            : vertical
            ? [a[0] + 8, (a[1] + b[1]) / 2 + 4, "start"]
            : [(a[0] + b[0]) / 2, a[1] - 7, "middle"];
          label = (
            <text x={lx} y={ly} textAnchor={anchor} fontSize="11.5" fontWeight="600" fill="#475569" stroke="#ffffff" strokeWidth="4" paintOrder="stroke">
              {p.edges[e.label]}
            </text>
          );
        }
        return (
          <g key={i}>
            <polyline
              points={pts.map((pt) => pt.join(",")).join(" ")}
              fill="none"
              stroke="#64748b"
              strokeWidth="1.5"
              strokeDasharray={e.dashed ? "5 4" : undefined}
              markerEnd="url(#nb-arrow)"
            />
            {label}
          </g>
        );
      })}
      {FLOW_NODES.map((n) => (
        <FlowNode key={n.id} n={n} lines={p.flow[n.id]} />
      ))}
    </svg>
  );
}

function SubTitle({ children }) {
  return <h3 className="nb-display text-lg font-semibold text-sky-950 sm:text-xl">{children}</h3>;
}

function ProcessSection({ t }) {
  const p = t.process;
  const methodIcons = [CreditCard, Wallet, PhoneCall];
  const confirmIcons = [ShieldCheck, RefreshCw, CalendarCheck, Mail, FileText];
  const cellLabel = "mb-0.5 block text-xs font-semibold uppercase tracking-wider text-slate-400 lg:sr-only";
  return (
    <section id="process" className="scroll-mt-16 bg-slate-50 py-20 sm:py-24" aria-labelledby="process-title">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-widest text-amber-700">{p.eyebrow}</p>
          <h2 id="process-title" className="nb-display nb-balance mt-2 text-2xl font-semibold text-sky-950 sm:text-3xl">
            {p.title}
          </h2>
          <p className="mt-3 text-base leading-relaxed text-slate-600">{p.sub}</p>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-8 lg:grid-cols-2">
          <div>
            <SubTitle>{p.actorsTitle}</SubTitle>
            <dl className="mt-4 divide-y divide-slate-200 rounded-3xl border border-slate-200 bg-white">
              {p.actors.map(([who, role]) => (
                <div key={who} className="grid grid-cols-1 gap-1 p-4 sm:grid-cols-3 sm:gap-4">
                  <dt className="font-semibold text-sky-950">{who}</dt>
                  <dd className="text-sm leading-relaxed text-slate-600 sm:col-span-2">{role}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div>
            <SubTitle>{p.goalsTitle}</SubTitle>
            <div className="mt-4 overflow-x-auto rounded-3xl border border-slate-200 bg-white">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs uppercase tracking-wider text-slate-500">
                    <th scope="col" className="p-4 font-semibold">
                      {p.goalsCols.goal}
                    </th>
                    <th scope="col" className="p-4 font-semibold">
                      {p.goalsCols.measure}
                    </th>
                    <th scope="col" className="p-4 text-right font-semibold">
                      {p.goalsCols.target}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {p.goals.map(([goal, measure, target]) => (
                    <tr key={goal}>
                      <th scope="row" className="p-4 font-semibold text-sky-950">
                        {goal}
                      </th>
                      <td className="p-4 text-slate-600">{measure}</td>
                      <td className="nb-num whitespace-nowrap p-4 text-right font-bold text-amber-700">{target}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div className="mt-14">
          <SubTitle>{p.journeyTitle}</SubTitle>
          <div className="mt-4 hidden grid-cols-12 gap-4 px-5 text-xs font-semibold uppercase tracking-wider text-slate-500 lg:grid" aria-hidden="true">
            <span className="col-span-3">{p.cols.step}</span>
            <span className="col-span-3">{p.cols.client}</span>
            <span className="col-span-3">{p.cols.site}</span>
            <span className="col-span-3">{p.cols.result}</span>
          </div>
          <ol className="mt-2 space-y-3">
            {p.steps.map(([title, client, site, result], i) => (
              <li key={title} className="grid grid-cols-1 gap-3 rounded-2xl border border-slate-200 bg-white p-5 lg:grid-cols-12 lg:gap-4">
                <p className="flex items-center gap-3 font-semibold text-sky-950 lg:col-span-3 lg:items-start">
                  <span className="nb-display nb-num grid h-8 w-8 shrink-0 place-items-center rounded-full bg-amber-100 text-sm font-semibold text-amber-800" aria-hidden="true">
                    {i + 1}
                  </span>
                  <span className="lg:pt-1">{title}</span>
                </p>
                <div className="text-sm leading-relaxed text-slate-600 lg:col-span-3">
                  <span className={cellLabel}>{p.cols.client}</span>
                  {client}
                </div>
                <div className="text-sm leading-relaxed text-slate-600 lg:col-span-3">
                  <span className={cellLabel}>{p.cols.site}</span>
                  {site}
                </div>
                <div className="text-sm font-medium leading-relaxed text-sky-900 lg:col-span-3">
                  <span className={cellLabel}>{p.cols.result}</span>
                  {result}
                </div>
              </li>
            ))}
          </ol>
        </div>

        <div className="mt-14">
          <SubTitle>{p.methodsTitle}</SubTitle>
          <ul className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
            {p.methods.map(([title, body, rule], i) => {
              const Icon = methodIcons[i];
              return (
                <li key={title} className="flex flex-col rounded-3xl border border-slate-200 bg-white p-6">
                  <span className="grid h-11 w-11 place-items-center rounded-2xl bg-sky-50 text-sky-800">
                    <Icon size={20} aria-hidden="true" />
                  </span>
                  <p className="nb-display mt-4 font-semibold text-sky-950">{title}</p>
                  <p className="mt-2 flex-1 text-sm leading-relaxed text-slate-600">{body}</p>
                  <p className="mt-4 rounded-xl bg-amber-50 p-3 text-sm text-amber-900">{rule}</p>
                </li>
              );
            })}
          </ul>
        </div>

        <div className="mt-14 grid grid-cols-1 gap-8 lg:grid-cols-2">
          <div>
            <SubTitle>{p.cardTitle}</SubTitle>
            <div className="mt-4 rounded-3xl bg-sky-950 p-6 text-white">
              <div className="flex flex-wrap gap-2">
                {["visa", "mastercard", "elcart"].map((b) => (
                  <span key={b} className="rounded-md border border-white/30 px-2.5 py-1 text-sm font-bold">
                    {t.pay.brands[b]}
                  </span>
                ))}
                <span className="flex items-center gap-1 rounded-md bg-white/10 px-2.5 py-1 text-sm font-semibold">
                  <Lock size={13} aria-hidden="true" />
                  3-D Secure
                </span>
              </div>
              <dl className="mt-5 space-y-4">
                {p.cardPoints.map(([q, a]) => (
                  <div key={q}>
                    <dt className="font-semibold text-amber-300">{q}</dt>
                    <dd className="mt-1 text-sm leading-relaxed text-sky-100">{a}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
          <div>
            <SubTitle>{p.casesTitle}</SubTitle>
            <dl className="mt-4 space-y-3">
              {p.cases.map(([title, body]) => (
                <div key={title} className="rounded-2xl border border-rose-100 bg-white p-4">
                  <dt className="flex items-center gap-2 font-semibold text-rose-800">
                    <AlertTriangle size={15} aria-hidden="true" />
                    {title}
                  </dt>
                  <dd className="mt-1 text-sm leading-relaxed text-slate-600">{body}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>

        <div className="mt-14">
          <SubTitle>{p.confirmTitle}</SubTitle>
          <ol className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {p.confirm.map(([title, body], i) => {
              const Icon = confirmIcons[i];
              return (
                <li key={title} className="rounded-2xl border border-slate-200 bg-white p-5">
                  <p className="flex items-center gap-2">
                    <span className="nb-num grid h-7 w-7 place-items-center rounded-full bg-emerald-50 text-xs font-bold text-emerald-700" aria-hidden="true">
                      {i + 1}
                    </span>
                    <Icon size={17} className="text-sky-700" aria-hidden="true" />
                  </p>
                  <p className="mt-3 font-semibold text-sky-950">{title}</p>
                  <p className="mt-1 text-sm leading-relaxed text-slate-600">{body}</p>
                </li>
              );
            })}
          </ol>
        </div>

        <div className="mt-14">
          <SubTitle>{p.flowTitle}</SubTitle>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600">{p.flowSub}</p>
          <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm text-slate-700">
            {Object.keys(FLOW_TONES).map((k) => (
              <li key={k} className="flex items-center gap-2">
                <span
                  className={`inline-block h-3.5 w-3.5 border-2 ${k === "decision" ? "rotate-45" : k === "end" || k === "stop" ? "rounded-full" : "rounded"}`}
                  style={{ background: FLOW_TONES[k].fill, borderColor: FLOW_TONES[k].stroke }}
                  aria-hidden="true"
                />
                {p.legend[k]}
              </li>
            ))}
          </ul>
          <p className="mt-3 text-xs text-slate-500 md:hidden">{p.flowScroll}</p>
          <div className="mt-3 overflow-x-auto rounded-3xl border border-slate-200 bg-white p-4" tabIndex={0} aria-label={p.flowLabel}>
            <Flowchart t={t} />
          </div>
        </div>
      </div>
    </section>
  );
}


/* ------------------------------------------------------------------ */
/* Sign-in modal (demo)                                                */
/* ------------------------------------------------------------------ */

function SignInModal({ t, onClose, onSignIn }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [error, setError] = useState(false);
  const s = t.signin;

  const submit = (e) => {
    e.preventDefault();
    if (!name.trim()) {
      setError(true);
      document.getElementById("signin-name").focus();
      return;
    }
    onSignIn({ name: name.trim(), email: email.trim() });
  };

  return (
    <Modal open onClose={onClose} labelledBy="signin-title" size="max-w-md">
      <form onSubmit={submit} noValidate className="p-6 sm:p-7">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <TundukMark className="h-9 w-9" />
            <h2 id="signin-title" className="nb-display text-xl font-semibold text-sky-950">
              {s.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.booking.close}
            className="nb-press grid h-9 w-9 place-items-center rounded-full text-slate-500 hover:bg-slate-100"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>
        <p className="mt-3 text-sm text-slate-600">{s.body}</p>
        <div className="mt-5 space-y-4">
          <div>
            <label htmlFor="signin-name" className={labelCls}>
              {s.name}
            </label>
            <input
              id="signin-name"
              data-autofocus
              type="text"
              autoComplete="name"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (e.target.value.trim()) setError(false);
              }}
              aria-invalid={error}
              aria-describedby={error ? "signin-name-err" : undefined}
              className={`${inputCls} ${borderFor(error)}`}
            />
            <FieldError id="signin-name-err" message={error ? s.errName : ""} />
          </div>
          <div>
            <label htmlFor="signin-email" className={labelCls}>
              {s.email}
            </label>
            <input
              id="signin-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={`${inputCls} ${borderFor(false)}`}
            />
          </div>
        </div>
        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button type="button" onClick={onClose} className="nb-press rounded-full border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50">
            {s.cancel}
          </button>
          <button type="submit" className="nb-press rounded-full bg-sky-800 px-6 py-3 text-sm font-semibold text-white hover:bg-sky-900">
            {s.submit}
          </button>
        </div>
      </form>
    </Modal>
  );
}

/* ------------------------------------------------------------------ */
/* Global styles                                                       */
/* ------------------------------------------------------------------ */

const STYLES = `
@import url('https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700;800&family=Unbounded:wght@500;600;700&display=swap');
.nb-root { font-family: 'Manrope', ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, Arial, sans-serif; background: #ffffff; color: #0f172a; }
.nb-display { font-family: 'Unbounded', 'Manrope', ui-sans-serif, system-ui, sans-serif; letter-spacing: -0.01em; }
.nb-balance { text-wrap: balance; }
.nb-num { font-variant-numeric: tabular-nums; }
.nb-root :focus-visible { outline: 2px solid #0284c7; outline-offset: 2px; }
.nb-press { transition: transform .15s ease, background-color .2s ease, color .2s ease, box-shadow .2s ease; }
.nb-press:active { transform: scale(.97); }
.nb-link { position: relative; transition: color .2s ease; }
.nb-link::after { content: ""; position: absolute; left: .75rem; right: .75rem; bottom: .3rem; height: 2px; border-radius: 2px; background: #f59e0b; transform: scaleX(0); transform-origin: left; transition: transform .25s ease; }
.nb-link:hover::after, .nb-link:focus-visible::after { transform: scaleX(1); }
.nb-card { transition: transform .25s ease, box-shadow .25s ease, border-color .25s ease; width: 100%; }
.nb-card:hover { transform: translateY(-4px); box-shadow: 0 18px 40px -18px rgba(8, 47, 73, .35); border-color: #bae6fd; }
.nb-zoom { transition: transform .6s ease; }
.nb-card:hover .nb-zoom { transform: scale(1.05); }
.nb-swap { transition: transform .3s ease; }
@keyframes nbRise { from { opacity: .001; transform: translateY(10px); } to { opacity: 1; transform: none; } }
@keyframes nbFade { from { opacity: 0; } to { opacity: 1; } }
@keyframes nbModal { from { opacity: 0; transform: translateY(16px) scale(.98); } to { opacity: 1; transform: none; } }
@keyframes nbMenu { from { opacity: 0; transform: translateY(-6px); } to { opacity: 1; transform: none; } }
@keyframes nbToast { from { opacity: 0; transform: translateY(12px); } to { opacity: 1; transform: none; } }
.nb-rise { animation: nbRise .45s ease both; }
.nb-backdrop { animation: nbFade .2s ease both; }
.nb-modal { animation: nbModal .28s cubic-bezier(.2,.8,.2,1) both; }
.nb-menu { animation: nbMenu .2s ease both; }
.nb-toast { animation: nbToast .3s ease both; }
.nb-spin { animation: nbSpin 1s linear infinite; }
@keyframes nbSpin { to { transform: rotate(360deg); } }
@media (prefers-reduced-motion: reduce) {
  .nb-root *, .nb-root *::before, .nb-root *::after { animation-duration: .01ms !important; animation-delay: 0ms !important; transition-duration: .01ms !important; }
  .nb-card:hover, .nb-card:hover .nb-zoom { transform: none; }
}
`;

/* ------------------------------------------------------------------ */
/* App                                                                 */
/* ------------------------------------------------------------------ */

function loadOrders() {
  try {
    const list = JSON.parse(window.localStorage.getItem("nb-orders") || "[]");
    return Array.isArray(list) ? list.filter((o) => o && destById(o.destId) && Array.isArray(o.history)) : [];
  } catch (e) {
    return [];
  }
}

export default function NomadBooking() {
  const [lang, setLangState] = useState(() => {
    try {
      const saved = window.localStorage.getItem("nb-lang");
      return saved === "ru" || saved === "en" ? saved : "en";
    } catch (e) {
      return "en";
    }
  });
  const [user, setUser] = useState(null);
  const [orders, setOrders] = useState(loadOrders);
  const [now, setNow] = useState(() => Date.now());
  const [source] = useState(detectSource);
  const [bookingDest, setBookingDest] = useState(null);
  const [payOrder, setPayOrder] = useState(null);
  const [cancelOrder, setCancelOrder] = useState(null);
  const [signInOpen, setSignInOpen] = useState(false);
  const [toast, setToast] = useState(null);
  const lastSaved = useRef(null);
  const t = T[lang];

  const setLang = (l) => {
    setLangState(l);
    try {
      window.localStorage.setItem("nb-lang", l);
    } catch (e) {
      /* storage unavailable; state still holds the choice */
    }
  };

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  useEffect(() => {
    try {
      window.localStorage.setItem("nb-orders", JSON.stringify(orders));
    } catch (e) {
      /* storage unavailable; orders live for this visit only */
    }
  }, [orders]);

  // Re-check seat holds so "Awaiting payment" turns into "Hold expired" on time.
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 15000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (!toast) return undefined;
    const id = setTimeout(() => setToast(null), 6000);
    return () => clearTimeout(id);
  }, [toast]);

  const saveOrder = (o) => {
    lastSaved.current = o;
    setNow(Date.now());
    setOrders((list) => {
      const i = list.findIndex((x) => x.ref === o.ref);
      if (i < 0) return [o, ...list];
      const next = list.slice();
      next[i] = o;
      return next;
    });
  };

  // The toast reports the last saved order once its window closes.
  const closeModal = (close) => {
    close(null);
    const o = lastSaved.current;
    lastSaved.current = null;
    if (o) setToast({ ref: o.ref, status: o.status });
  };

  const modalOpen = bookingDest || payOrder || cancelOrder;
  const toastText = toast && t.toasts[toast.status] ? t.toasts[toast.status](toast.ref) : null;

  return (
    <div className="nb-root min-h-screen">
      <style>{STYLES}</style>
      <Header
        t={t}
        lang={lang}
        setLang={setLang}
        user={user}
        onSignIn={() => setSignInOpen(true)}
        onSignOut={() => setUser(null)}
      />
      <main>
        <Hero t={t} lang={lang} />
        <Catalog t={t} lang={lang} onBook={setBookingDest} />
        <ProcessSection t={t} />
        <OrdersSection t={t} lang={lang} orders={orders} now={now} onPay={setPayOrder} onCancel={setCancelOrder} />
        <TravelInfo t={t} />
        <About t={t} />
      </main>
      <Footer t={t} />

      {bookingDest && (
        <BookingModal
          key={bookingDest.id}
          dest={bookingDest}
          t={t}
          lang={lang}
          user={user}
          orders={orders}
          source={source}
          onSave={saveOrder}
          onClose={() => closeModal(setBookingDest)}
          onOpenOrders={() => {
            closeModal(setBookingDest);
            setTimeout(() => scrollToSection("orders"), 60);
          }}
        />
      )}

      {payOrder && <PayModal key={payOrder.ref} order={payOrder} t={t} lang={lang} onSave={saveOrder} onClose={() => closeModal(setPayOrder)} />}

      {cancelOrder && (
        <CancelModal
          key={cancelOrder.ref}
          order={cancelOrder}
          t={t}
          lang={lang}
          onClose={() => setCancelOrder(null)}
          onConfirm={(o) => {
            saveOrder(o);
            closeModal(setCancelOrder);
          }}
        />
      )}

      {signInOpen && (
        <SignInModal
          t={t}
          onClose={() => setSignInOpen(false)}
          onSignIn={(u) => {
            setUser(u);
            setSignInOpen(false);
          }}
        />
      )}

      <div className="pointer-events-none fixed inset-x-0 bottom-4 z-40 flex justify-center px-4" aria-live="polite">
        {toastText && !modalOpen && (
          <div className="nb-toast pointer-events-auto flex max-w-md items-start gap-3 rounded-2xl bg-sky-950 px-4 py-3 text-sm text-white shadow-2xl">
            <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-amber-300" aria-hidden="true" />
            <p className="flex-1">{toastText}</p>
            <button
              type="button"
              onClick={() => setToast(null)}
              aria-label={t.dismiss}
              className="nb-press -mr-1 grid h-7 w-7 place-items-center rounded-full text-sky-200 hover:bg-white/10 hover:text-white"
            >
              <X size={15} aria-hidden="true" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
