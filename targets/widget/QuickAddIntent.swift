// Quick-add App Intent — the native half of Sprint 21.
//
// Lets the user log a movement WITHOUT opening COOPER: from the Control
// Center button (iOS 18), the Shortcuts app or Siri, the system prompts for
// category → amount → concept (App Intents resolves missing required
// parameters interactively, the reel's chain). Runs out-of-process, so it
// can't touch the app's SQLite store: it APPENDS the movement to a JSON queue
// in the shared App Group, and the app drains it on next foreground
// (`use-quick-add-sync.ts`). The category menu is populated from the catalog
// the app publishes (localized in JS), so it never drifts from the app.
//
// The chrome titles are LocalizedStringResource literals in the source
// language (Spanish); a String Catalog can localize them later without code
// changes. The menu labels and the confirmation dialog are already localized.

import AppIntents
import SwiftUI
import WidgetKit

// Must match the JS side: app.json's app group, and the keys in
// `src/data/quick-add-repository.ts`.
private let quickAddAppGroup = "group.com.sergisarrio.cooper"
private let quickAddCatalogKey = "cooper.quickAdd.catalog.v1"
private let quickAddQueueKey = "cooper.quickAdd.queue.v1"
private let quickAddSchema = 1

private var quickAddIsEnglish: Bool {
  Locale.preferredLanguages.first?.hasPrefix("en") ?? false
}

private func quickAddLocalized(_ es: String, _ en: String) -> String {
  quickAddIsEnglish ? en : es
}

// MARK: - Catalog (published by the app)

private struct QuickAddCatalogDTO: Decodable {
  let schema: Int
  let minorUnitFactor: Int
  let currencyCode: String
  let categories: [CategoryDTO]

  struct CategoryDTO: Decodable {
    let id: String
    let type: String
    let label: String
  }
}

private func loadQuickAddCatalog() -> QuickAddCatalogDTO? {
  guard
    let raw = UserDefaults(suiteName: quickAddAppGroup)?.string(forKey: quickAddCatalogKey),
    let data = raw.data(using: .utf8),
    let catalog = try? JSONDecoder().decode(QuickAddCatalogDTO.self, from: data),
    catalog.schema == quickAddSchema
  else {
    return nil
  }
  return catalog
}

// MARK: - Category entity (the "which category?" menu)

struct QuickAddCategory: AppEntity {
  let id: String
  /// Its movement type (`expense` / `income`) — picking a category implies it.
  let type: String
  let label: String

  static var typeDisplayRepresentation: TypeDisplayRepresentation {
    TypeDisplayRepresentation(name: "Categoría")
  }

  var displayRepresentation: DisplayRepresentation {
    DisplayRepresentation(title: "\(label)")
  }

  static var defaultQuery = QuickAddCategoryQuery()
}

struct QuickAddCategoryQuery: EntityQuery {
  private func all() -> [QuickAddCategory] {
    (loadQuickAddCatalog()?.categories ?? []).map {
      QuickAddCategory(id: $0.id, type: $0.type, label: $0.label)
    }
  }

  func entities(for identifiers: [String]) async throws -> [QuickAddCategory] {
    all().filter { identifiers.contains($0.id) }
  }

  func suggestedEntities() async throws -> [QuickAddCategory] {
    all()
  }
}

// MARK: - Errors

enum QuickAddError: Error, CustomLocalizedStringResourceConvertible {
  case invalidAmount

  var localizedStringResource: LocalizedStringResource {
    switch self {
    case .invalidAmount:
      return "\(quickAddLocalized("El importe debe ser mayor que cero.", "The amount must be greater than zero."))"
    }
  }
}

// MARK: - The intent

struct RegisterMovementIntent: AppIntent {
  static var title: LocalizedStringResource = "Registrar movimiento"
  static var description = IntentDescription("Apunta un ingreso o gasto en COOPER.")
  /// Keep it in the sheet — the whole point is not to open the app.
  static var openAppWhenRun = false

  @Parameter(title: "Categoría")
  var category: QuickAddCategory

  @Parameter(title: "Importe")
  var amount: Double

  @Parameter(title: "Concepto")
  var concept: String

  static var parameterSummary: some ParameterSummary {
    Summary("Registrar \(\.$amount) en \(\.$category): \(\.$concept)")
  }

  func perform() async throws -> some IntentResult & ProvidesDialog {
    let factor = loadQuickAddCatalog()?.minorUnitFactor ?? 100
    let cents = Int((amount * Double(factor)).rounded())
    guard cents > 0 else {
      throw QuickAddError.invalidAmount
    }

    let item: [String: Any] = [
      "id": UUID().uuidString,
      "type": category.type,
      "categoryId": category.id,
      "concept": concept,
      "amountCents": cents,
      "dateISO": quickAddTodayISO(),
      "status": "paid",
    ]
    enqueueQuickAdd(item)

    return .result(
      dialog: IntentDialog("\(quickAddLocalized("Registrado en COOPER.", "Logged in COOPER."))")
    )
  }
}

// MARK: - Queue append (App Group)

private func quickAddTodayISO() -> String {
  let formatter = DateFormatter()
  formatter.locale = Locale(identifier: "en_US_POSIX")
  formatter.dateFormat = "yyyy-MM-dd"
  return formatter.string(from: Date())
}

private func enqueueQuickAdd(_ item: [String: Any]) {
  let defaults = UserDefaults(suiteName: quickAddAppGroup)
  var items: [[String: Any]] = []
  if
    let raw = defaults?.string(forKey: quickAddQueueKey),
    let data = raw.data(using: .utf8),
    let object = try? JSONSerialization.jsonObject(with: data) as? [String: Any],
    let existing = object["items"] as? [[String: Any]]
  {
    items = existing
  }
  items.append(item)

  let envelope: [String: Any] = ["schema": quickAddSchema, "items": items]
  if
    let data = try? JSONSerialization.data(withJSONObject: envelope),
    let raw = String(data: data, encoding: .utf8)
  {
    defaults?.set(raw, forKey: quickAddQueueKey)
  }
}

// MARK: - App Shortcuts (Siri / Spotlight / Shortcuts gallery)

// Surfaces "Registrar movimiento" as a first-class App Shortcut so it appears
// by name in Siri, Spotlight and the Shortcuts gallery without the user
// building a shortcut by hand. The interactive prompt chain works from these
// foreground surfaces (unlike a Control Center control, which iOS does not let
// present parameter prompts — that button was removed).
struct CooperAppShortcuts: AppShortcutsProvider {
  static var appShortcuts: [AppShortcut] {
    AppShortcut(
      intent: RegisterMovementIntent(),
      phrases: [
        "Registrar movimiento en \(.applicationName)",
        "Registrar un gasto en \(.applicationName)",
        "Apuntar un movimiento en \(.applicationName)",
        "Log a movement in \(.applicationName)",
        "Add a movement in \(.applicationName)",
      ],
      shortTitle: "Registrar movimiento",
      systemImageName: "plus.circle.fill"
    )
  }
}
