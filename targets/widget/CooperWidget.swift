// COOPER home-screen widget (WidgetKit).
//
// Renders the month summary the app publishes into the shared App Group
// store (see src/data/widget-repository.ts). Every display string arrives
// PRE-FORMATTED from the app — money formatting and i18n live on the JS
// side; this file only decodes JSON and lays it out. The only strings born
// here are the placeholder/gallery texts, localized against the system
// language with the app's own rule (English systems get English, everything
// else Spanish).

import SwiftUI
import WidgetKit

// MARK: - Shared-store contract (mirrors src/core/widget/widget-summary.ts)

private let appGroup = "group.com.sergisarrio.cooper"
private let summaryKey = "cooper.widget.summary.v1"
private let supportedSchemaVersion = 1

struct WidgetMetric: Codable {
  let cents: Int
  let formatted: String
}

struct WidgetBudget: Codable {
  let percent: Int
  let formatted: String
  let ratio: Double
  let over: Bool
}

struct WidgetLabels: Codable {
  let remaining: String
  let income: String
  let expense: String
  let saving: String
  let budgetUsed: String
  // Section headers for the large family. Optional so payloads written before
  // these existed still decode (the app republishes a full one on launch).
  let accumulated: String?
  let expenseShare: String?
  let check: String?
  let ladder: String?
  let goals: String?
}

struct WidgetPendingClose: Codable {
  let monthKey: String
  let label: String
}

// MARK: - Large / lock-screen extras (added after schema 1, all Optional)

struct WidgetCheck: Codable {
  let pendingCount: Int
  let overBudgetCount: Int
  let pendingLabel: String?
  let overBudgetLabel: String?
}

struct WidgetLadder: Codable {
  let levelIndex: Int
  let levelName: String
  let progress: Double?
  let caption: String
}

struct WidgetGoals: Codable {
  let ratio: Double?
  let caption: String
}

struct WidgetExpenseShare: Codable {
  let label: String
  let percent: Int
  let colorHex: String
}

struct WidgetSummary: Codable {
  let schemaVersion: Int
  let monthKey: String
  let monthLabel: String
  let updatedAtISO: String
  let language: String
  // The app's theme preference ('light' | 'dark' | 'system'). Optional so
  // payloads written before it existed decode unchanged; nil is treated as
  // 'system' (the widget then follows the OS, as it always did).
  let theme: String?
  let labels: WidgetLabels
  let remaining: WidgetMetric
  let income: WidgetMetric
  let expense: WidgetMetric
  let saving: WidgetMetric
  let budget: WidgetBudget?
  // Optional so summaries written before the monthly close decode unchanged.
  let pendingClose: WidgetPendingClose?
  // All Optional: consumed by the large and lock-screen families and added
  // after schema 1. A payload without them (or an older one) decodes cleanly
  // and the big widget just renders the blocks it has.
  let accumulated: WidgetMetric?
  let check: WidgetCheck?
  let ladder: WidgetLadder?
  let goals: WidgetGoals?
  let expenseShares: [WidgetExpenseShare]?
}

func loadSummary() -> WidgetSummary? {
  guard
    let raw = UserDefaults(suiteName: appGroup)?.string(forKey: summaryKey),
    let data = raw.data(using: .utf8),
    let summary = try? JSONDecoder().decode(WidgetSummary.self, from: data),
    summary.schemaVersion == supportedSchemaVersion
  else {
    return nil
  }
  return summary
}

// MARK: - Placeholder localization (same rule as resolveDeviceLanguage())

private var isEnglish: Bool {
  Locale.preferredLanguages.first?.hasPrefix("en") ?? false
}

private func localized(_ es: String, _ en: String) -> String {
  isEnglish ? en : es
}

extension WidgetSummary {
  /// Sample data for the widget gallery and the redacted placeholder.
  static var sample: WidgetSummary {
    let en = isEnglish
    return WidgetSummary(
      schemaVersion: supportedSchemaVersion,
      monthKey: "2026-07",
      monthLabel: en ? "July 2026" : "julio de 2026",
      updatedAtISO: "",
      language: en ? "en" : "es",
      theme: "system",
      labels: WidgetLabels(
        remaining: en ? "Money left" : "Dinero restante",
        income: en ? "Income" : "Ingresos",
        expense: en ? "Expenses" : "Gastos",
        saving: en ? "Savings" : "Ahorros",
        budgetUsed: en ? "Budget used" : "Presupuesto usado",
        accumulated: en ? "Accumulated" : "Acumulado",
        expenseShare: en ? "Expense split" : "Reparto de gastos",
        check: en ? "Month check" : "Check del mes",
        ladder: en ? "Ladder" : "Escalera",
        goals: en ? "Goals" : "Objetivos"
      ),
      remaining: WidgetMetric(cents: 84_050, formatted: en ? "€840.50" : "840,50 €"),
      income: WidgetMetric(cents: 230_000, formatted: en ? "€2,300" : "2.300 €"),
      expense: WidgetMetric(cents: 115_950, formatted: en ? "€1,159.50" : "1.159,50 €"),
      saving: WidgetMetric(cents: 30_000, formatted: en ? "€300" : "300 €"),
      budget: WidgetBudget(percent: 64, formatted: "64 %", ratio: 0.64, over: false),
      pendingClose: nil,
      accumulated: WidgetMetric(cents: 512_340, formatted: en ? "€5,123.40" : "5.123,40 €"),
      check: WidgetCheck(
        pendingCount: 2,
        overBudgetCount: 1,
        pendingLabel: en ? "2 payments pending" : "2 pagos pendientes",
        overBudgetLabel: en ? "1 category over" : "1 categoría pasada"
      ),
      ladder: WidgetLadder(
        levelIndex: 3,
        levelName: en ? "Emergency fund" : "Fondo de emergencia",
        progress: 0.4,
        caption: en ? "Level 3 of 5" : "Nivel 3 de 5"
      ),
      goals: WidgetGoals(ratio: 0.3, caption: en ? "Assigned €300 of €1,000" : "Asignado 300 € de 1.000 €"),
      expenseShares: [
        WidgetExpenseShare(label: en ? "Rent" : "Alquiler", percent: 45, colorHex: "#FF5C00"),
        WidgetExpenseShare(label: en ? "Food" : "Comida", percent: 30, colorHex: "#FFB020"),
        WidgetExpenseShare(label: en ? "Leisure" : "Ocio", percent: 15, colorHex: "#2FB8A6"),
        WidgetExpenseShare(label: en ? "Others" : "Otros", percent: 10, colorHex: "#8A8A8A"),
      ]
    )
  }
}

// MARK: - Monthly-close nudge

private func monthKey(of date: Date) -> String {
  let formatter = DateFormatter()
  formatter.calendar = Calendar(identifier: .gregorian)
  formatter.dateFormat = "yyyy-MM"
  return formatter.string(from: date)
}

extension SummaryEntry {
  /// The nudge to render, if any. Two sources:
  /// 1. The app published one (previous month has movements and no close).
  /// 2. The whole summary belongs to a month that ended and the app was
  ///    never opened since — it cannot have been closed (closing happens
  ///    in-app and republishes), so the widget flags it on its own. The
  ///    entry date (not `Date()`) drives the comparison, so the timeline
  ///    entry scheduled at the month boundary flips it deterministically.
  var pendingCloseLabel: String? {
    guard let summary else { return nil }
    if let pending = summary.pendingClose {
      return pending.label
    }
    if summary.monthKey < monthKey(of: date) {
      return localized("\(summary.monthLabel) sin cerrar", "\(summary.monthLabel) still open")
    }
    return nil
  }
}

// MARK: - Timeline

struct SummaryEntry: TimelineEntry {
  let date: Date
  /// Nil until the app has published once (fresh install).
  let summary: WidgetSummary?
}

struct SummaryProvider: TimelineProvider {
  func placeholder(in context: Context) -> SummaryEntry {
    SummaryEntry(date: .now, summary: .sample)
  }

  func getSnapshot(in context: Context, completion: @escaping (SummaryEntry) -> Void) {
    completion(SummaryEntry(date: .now, summary: loadSummary() ?? .sample))
  }

  func getTimeline(in context: Context, completion: @escaping (Timeline<SummaryEntry>) -> Void) {
    // Two entries: one now, one when the month turns over — that second one
    // lets the widget flag "month not closed" on its own even if the app is
    // never opened. Everything else only changes when the app writes the
    // store and calls reloadTimelines.
    let summary = loadSummary()
    let calendar = Calendar.current
    let nextMonthStart =
      calendar.nextDate(
        after: .now,
        matching: DateComponents(day: 1, hour: 0, minute: 5),
        matchingPolicy: .nextTime
      ) ?? .now.addingTimeInterval(31 * 24 * 3600)
    completion(Timeline(
      entries: [
        SummaryEntry(date: .now, summary: summary),
        SummaryEntry(date: nextMonthStart, summary: summary),
      ],
      policy: .after(nextMonthStart)
    ))
  }
}

// MARK: - Views

/// Parses a "#RRGGBB" payload color. The expense-split slices travel as hex
/// (the in-app chart uses the same fixed palette identically in light and
/// dark), so no per-appearance colorset is needed for them.
extension Color {
  init(hex: String) {
    let cleaned = hex.hasPrefix("#") ? String(hex.dropFirst()) : hex
    var value: UInt64 = 0
    Scanner(string: cleaned).scanHexInt64(&value)
    let red = Double((value & 0xFF0000) >> 16) / 255
    let green = Double((value & 0x00FF00) >> 8) / 255
    let blue = Double(value & 0x0000FF) / 255
    self.init(.sRGB, red: red, green: green, blue: blue, opacity: 1)
  }
}

/// Hero block: caption, big remaining amount, month. Used by both families.
struct RemainingHero: View {
  let summary: WidgetSummary

  var body: some View {
    VStack(alignment: .leading, spacing: 2) {
      Text(summary.labels.remaining)
        .font(.caption2.weight(.semibold))
        .foregroundStyle(Color("$textSecondary"))
        .textCase(.uppercase)
      Text(summary.remaining.formatted)
        .font(.system(.title2, design: .rounded).weight(.bold))
        .foregroundStyle(Color("$text"))
        .lineLimit(1)
        .minimumScaleFactor(0.55)
      Text(summary.monthLabel)
        .font(.caption2)
        .foregroundStyle(Color("$textSecondary"))
    }
  }
}

/// The Dashboard's "budget used" bar, miniaturized. Red past 100 %.
struct BudgetBar: View {
  let budget: WidgetBudget
  let label: String

  var body: some View {
    VStack(alignment: .leading, spacing: 3) {
      HStack {
        Text(label)
          .font(.caption2)
          .foregroundStyle(Color("$textSecondary"))
        Spacer()
        Text(budget.formatted)
          .font(.caption2.weight(.semibold))
          .foregroundStyle(budget.over ? Color("$danger") : Color("$text"))
      }
      GeometryReader { proxy in
        ZStack(alignment: .leading) {
          Capsule().fill(Color("$backgroundSelected"))
          Capsule()
            .fill(budget.over ? Color("$danger") : Color("$accent"))
            .frame(width: max(6, proxy.size.width * budget.ratio))
        }
      }
      .frame(height: 6)
    }
  }
}

/// The monthly-close nudge: a dot + pre-formatted label in the accent color.
struct PendingCloseBadge: View {
  let label: String

  var body: some View {
    HStack(spacing: 4) {
      Circle()
        .fill(Color("$accent"))
        .frame(width: 5, height: 5)
      Text(label)
        .font(.caption2.weight(.semibold))
        .foregroundStyle(Color("$accent"))
        .lineLimit(1)
        .minimumScaleFactor(0.7)
    }
  }
}

/// One caption+amount line of the medium widget's totals column.
struct TotalRow: View {
  let label: String
  let value: String

  var body: some View {
    HStack(alignment: .firstTextBaseline) {
      Text(label)
        .font(.caption2)
        .foregroundStyle(Color("$textSecondary"))
      Spacer(minLength: 8)
      Text(value)
        .font(.system(.footnote, design: .rounded).weight(.semibold))
        .foregroundStyle(Color("$text"))
        .lineLimit(1)
        .minimumScaleFactor(0.6)
    }
  }
}

/// Fresh install: the store is empty until the app runs once.
struct EmptyState: View {
  var body: some View {
    VStack(alignment: .leading, spacing: 4) {
      Text("COOPER")
        .font(.system(.footnote, design: .rounded).weight(.bold))
        .foregroundStyle(Color("$accent"))
      Text(localized("Abre la app para ver aquí tu dinero restante.",
                     "Open the app to see your money left here."))
        .font(.caption)
        .foregroundStyle(Color("$textSecondary"))
    }
    .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
  }
}

struct SmallWidgetView: View {
  let summary: WidgetSummary
  let pendingCloseLabel: String?

  var body: some View {
    VStack(alignment: .leading, spacing: 0) {
      RemainingHero(summary: summary)
      if let pendingCloseLabel {
        PendingCloseBadge(label: pendingCloseLabel)
          .padding(.top, 3)
      }
      Spacer(minLength: 4)
      if let budget = summary.budget {
        BudgetBar(budget: budget, label: summary.labels.budgetUsed)
      }
    }
    .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
  }
}

struct MediumWidgetView: View {
  let summary: WidgetSummary
  let pendingCloseLabel: String?

  var body: some View {
    HStack(alignment: .top, spacing: 16) {
      VStack(alignment: .leading, spacing: 0) {
        RemainingHero(summary: summary)
        if let pendingCloseLabel {
          PendingCloseBadge(label: pendingCloseLabel)
            .padding(.top, 3)
        }
        Spacer(minLength: 4)
        if let budget = summary.budget {
          BudgetBar(budget: budget, label: summary.labels.budgetUsed)
        }
      }
      VStack(alignment: .leading, spacing: 8) {
        TotalRow(label: summary.labels.income, value: summary.income.formatted)
        TotalRow(label: summary.labels.expense, value: summary.expense.formatted)
        TotalRow(label: summary.labels.saving, value: summary.saving.formatted)
      }
      .frame(maxWidth: .infinity, alignment: .topLeading)
      .padding(.top, 2)
    }
    .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
  }
}

// MARK: - Large-family blocks

/// A tiny caption above a block (uppercase, secondary), shared by the blocks.
struct BlockHeader: View {
  let title: String

  var body: some View {
    Text(title)
      .font(.caption2.weight(.semibold))
      .foregroundStyle(Color("$textSecondary"))
      .textCase(.uppercase)
  }
}

/// A slim progress bar (level / goals completion). Track + accent fill.
struct MiniBar: View {
  let ratio: Double

  var body: some View {
    GeometryReader { proxy in
      ZStack(alignment: .leading) {
        Capsule().fill(Color("$backgroundSelected"))
        Capsule()
          .fill(Color("$accent"))
          .frame(width: max(4, proxy.size.width * CGFloat(min(1, max(0, ratio)))))
      }
    }
    .frame(height: 5)
  }
}

/// The Dashboard's "Reparto de gastos": a segmented proportion bar (colors
/// from the payload) plus a compact legend so color never carries meaning
/// alone.
struct ExpenseShareBar: View {
  let title: String
  let shares: [WidgetExpenseShare]

  var body: some View {
    VStack(alignment: .leading, spacing: 5) {
      BlockHeader(title: title)
      GeometryReader { proxy in
        HStack(spacing: 1) {
          ForEach(Array(shares.enumerated()), id: \.offset) { _, share in
            Color(hex: share.colorHex)
              .frame(width: max(3, proxy.size.width * CGFloat(share.percent) / 100))
          }
          Spacer(minLength: 0)
        }
      }
      .frame(height: 8)
      .clipShape(Capsule())
      VStack(alignment: .leading, spacing: 2) {
        ForEach(Array(shares.prefix(3).enumerated()), id: \.offset) { _, share in
          HStack(spacing: 5) {
            Circle().fill(Color(hex: share.colorHex)).frame(width: 6, height: 6)
            Text(share.label)
              .font(.caption2)
              .foregroundStyle(Color("$text"))
              .lineLimit(1)
            Spacer(minLength: 6)
            Text("\(share.percent) %")
              .font(.caption2)
              .foregroundStyle(Color("$textSecondary"))
          }
        }
      }
    }
  }
}

/// The Escalera's current level: name + progress + "Nivel N de 5".
struct LadderBlock: View {
  let title: String
  let ladder: WidgetLadder

  var body: some View {
    VStack(alignment: .leading, spacing: 3) {
      BlockHeader(title: title)
      Text(ladder.levelName)
        .font(.footnote.weight(.semibold))
        .foregroundStyle(Color("$text"))
        .lineLimit(1)
        .minimumScaleFactor(0.7)
      if let progress = ladder.progress {
        MiniBar(ratio: progress)
      }
      Text(ladder.caption)
        .font(.caption2)
        .foregroundStyle(Color("$textSecondary"))
        .lineLimit(1)
    }
  }
}

/// Personal savings goals aggregate: progress + "Asignado X de Y".
struct GoalsBlock: View {
  let title: String
  let goals: WidgetGoals

  var body: some View {
    VStack(alignment: .leading, spacing: 3) {
      BlockHeader(title: title)
      if let ratio = goals.ratio {
        MiniBar(ratio: ratio)
      }
      Text(goals.caption)
        .font(.caption2)
        .foregroundStyle(Color("$text"))
        .lineLimit(2)
        .minimumScaleFactor(0.8)
    }
  }
}

/// One Check line: a colored dot + pre-formatted label.
struct CheckLine: View {
  let text: String
  let color: Color

  var body: some View {
    HStack(spacing: 5) {
      Circle().fill(color).frame(width: 5, height: 5)
      Text(text)
        .font(.caption2)
        .foregroundStyle(Color("$text"))
        .lineLimit(1)
        .minimumScaleFactor(0.7)
    }
  }
}

/// The monthly Check, condensed: pending payments (accent) and over-budget
/// categories (danger). Each line is hidden when that dimension is clean.
struct CheckBlock: View {
  let title: String
  let check: WidgetCheck

  var body: some View {
    VStack(alignment: .leading, spacing: 4) {
      BlockHeader(title: title)
      if let pending = check.pendingLabel {
        CheckLine(text: pending, color: Color("$accent"))
      }
      if let over = check.overBudgetLabel {
        CheckLine(text: over, color: Color("$danger"))
      }
    }
  }
}

struct LargeWidgetView: View {
  let summary: WidgetSummary
  let pendingCloseLabel: String?

  var body: some View {
    VStack(alignment: .leading, spacing: 10) {
      HStack(alignment: .top, spacing: 16) {
        VStack(alignment: .leading, spacing: 0) {
          RemainingHero(summary: summary)
          if let pendingCloseLabel {
            PendingCloseBadge(label: pendingCloseLabel)
              .padding(.top, 3)
          }
          Spacer(minLength: 6)
          if let budget = summary.budget {
            BudgetBar(budget: budget, label: summary.labels.budgetUsed)
          }
        }
        VStack(alignment: .leading, spacing: 7) {
          TotalRow(label: summary.labels.income, value: summary.income.formatted)
          TotalRow(label: summary.labels.expense, value: summary.expense.formatted)
          TotalRow(label: summary.labels.saving, value: summary.saving.formatted)
          if let accumulated = summary.accumulated, let label = summary.labels.accumulated {
            Rectangle()
              .fill(Color("$backgroundSelected"))
              .frame(height: 1)
              .padding(.vertical, 1)
            TotalRow(label: label, value: accumulated.formatted)
          }
        }
        .frame(maxWidth: .infinity, alignment: .topLeading)
        .padding(.top, 2)
      }

      if let shares = summary.expenseShares, !shares.isEmpty {
        ExpenseShareBar(title: summary.labels.expenseShare ?? "", shares: shares)
      }

      if summary.ladder != nil || summary.goals != nil {
        HStack(alignment: .top, spacing: 14) {
          if let ladder = summary.ladder {
            LadderBlock(title: summary.labels.ladder ?? "", ladder: ladder)
              .frame(maxWidth: .infinity, alignment: .leading)
          }
          if let goals = summary.goals {
            GoalsBlock(title: summary.labels.goals ?? "", goals: goals)
              .frame(maxWidth: .infinity, alignment: .leading)
          }
        }
      }

      if let check = summary.check {
        CheckBlock(title: summary.labels.check ?? "", check: check)
      }

      Spacer(minLength: 0)
    }
    .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
  }
}

// MARK: - Lock-screen (accessory) families
//
// These render on the lock screen, monochrome and tinted by the system, so
// they deliberately use the default (primary/secondary) foreground and the
// widget-accent instead of the app's $text/$widgetBackground tokens — a
// themed near-black color would vanish against the vibrant material.

struct AccessoryCircularView: View {
  let summary: WidgetSummary

  var body: some View {
    if let budget = summary.budget {
      Gauge(value: budget.ratio) {
        Text(summary.labels.budgetUsed)
      } currentValueLabel: {
        Text(budget.formatted)
          .minimumScaleFactor(0.5)
          .lineLimit(1)
      }
      .gaugeStyle(.accessoryCircularCapacity)
      .widgetAccentable()
    } else {
      Text(summary.remaining.formatted)
        .font(.system(.headline, design: .rounded))
        .minimumScaleFactor(0.4)
        .lineLimit(1)
    }
  }
}

struct AccessoryRectangularView: View {
  let summary: WidgetSummary
  let pendingCloseLabel: String?

  var body: some View {
    VStack(alignment: .leading, spacing: 1) {
      Text(summary.labels.remaining)
        .font(.caption2)
        .widgetAccentable()
      Text(summary.remaining.formatted)
        .font(.headline)
        .minimumScaleFactor(0.6)
        .lineLimit(1)
      if let pendingCloseLabel {
        Text(pendingCloseLabel)
          .font(.caption2)
          .foregroundStyle(.secondary)
          .lineLimit(1)
      } else if let budget = summary.budget {
        Text("\(summary.labels.budgetUsed) · \(budget.formatted)")
          .font(.caption2)
          .foregroundStyle(.secondary)
          .lineLimit(1)
      }
    }
    .frame(maxWidth: .infinity, alignment: .leading)
  }
}

struct AccessoryInlineView: View {
  let summary: WidgetSummary

  // Inline accessories render a single line beside the clock.
  var body: some View {
    Text("\(summary.labels.remaining): \(summary.remaining.formatted)")
  }
}

/// Applies the right container background per family: the app's cream/black
/// token for home-screen widgets, the system's vibrant accessory backing for
/// lock-screen ones (a solid color would render as a flat desaturated shape).
struct WidgetContainerBackground: ViewModifier {
  let family: WidgetFamily

  func body(content: Content) -> some View {
    switch family {
    case .accessoryCircular, .accessoryRectangular, .accessoryInline:
      content.containerBackground(for: .widget) { AccessoryWidgetBackground() }
    default:
      content.containerBackground(Color("$widgetBackground"), for: .widget)
    }
  }
}

/// Forces the color scheme to the app's theme when it is 'light' or 'dark',
/// so the home-screen widget matches the app instead of the OS. Applied as
/// the OUTERMOST modifier so it also drives the container background's token.
struct WidgetColorScheme: ViewModifier {
  let scheme: ColorScheme?

  func body(content: Content) -> some View {
    if let scheme {
      content.environment(\.colorScheme, scheme)
    } else {
      content
    }
  }
}

struct CooperWidgetView: View {
  @Environment(\.widgetFamily) private var family
  let entry: SummaryEntry

  /// The scheme to force, or nil to follow the OS. Only home-screen families
  /// honor the app theme; the lock-screen accessories are always system-tinted.
  private var forcedColorScheme: ColorScheme? {
    switch family {
    case .accessoryCircular, .accessoryRectangular, .accessoryInline:
      return nil
    default:
      switch entry.summary?.theme {
      case "dark": return .dark
      case "light": return .light
      default: return nil  // 'system' or nil → follow the OS, live.
      }
    }
  }

  var body: some View {
    content
      // Opens the app on the Panel (Dashboard) — decided in Sprint 7: the
      // widget IS the dashboard glance, so the tap lands on its full version.
      .widgetURL(URL(string: "cooper://"))
      .modifier(WidgetContainerBackground(family: family))
      .modifier(WidgetColorScheme(scheme: forcedColorScheme))
  }

  @ViewBuilder private var content: some View {
    if let summary = entry.summary {
      switch family {
      case .systemLarge:
        LargeWidgetView(summary: summary, pendingCloseLabel: entry.pendingCloseLabel)
      case .systemMedium:
        MediumWidgetView(summary: summary, pendingCloseLabel: entry.pendingCloseLabel)
      case .accessoryCircular:
        AccessoryCircularView(summary: summary)
      case .accessoryRectangular:
        AccessoryRectangularView(summary: summary, pendingCloseLabel: entry.pendingCloseLabel)
      case .accessoryInline:
        AccessoryInlineView(summary: summary)
      default:
        SmallWidgetView(summary: summary, pendingCloseLabel: entry.pendingCloseLabel)
      }
    } else {
      // Fresh install: the store is empty until the app runs once.
      switch family {
      case .accessoryInline:
        Text("COOPER")
      case .accessoryCircular:
        Text("—")
      default:
        EmptyState()
      }
    }
  }
}

// MARK: - Widget definition

struct CooperWidget: Widget {
  let kind = "CooperWidget"

  var body: some WidgetConfiguration {
    StaticConfiguration(kind: kind, provider: SummaryProvider()) { entry in
      // The container background is applied per family inside the view, so the
      // lock-screen families get the vibrant accessory backing instead.
      CooperWidgetView(entry: entry)
    }
    .configurationDisplayName(localized("Dinero restante", "Money left"))
    .description(localized(
      "Tu dinero restante del mes y el presupuesto usado, sin abrir la app.",
      "Your month's money left and budget used, without opening the app."
    ))
    .supportedFamilies([
      .systemSmall,
      .systemMedium,
      .systemLarge,
      .accessoryCircular,
      .accessoryRectangular,
      .accessoryInline,
    ])
  }
}

@main
struct CooperWidgetBundle: WidgetBundle {
  var body: some Widget {
    CooperWidget()
  }
}
