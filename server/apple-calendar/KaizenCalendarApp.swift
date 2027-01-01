
import SwiftUI
import EventKit
import AppKit

@main
struct KaizenCalendarApp: App {
    var body: some Scene {
        WindowGroup {
            CalendarReaderView()
        }
    }
}

struct CalendarReaderView: View {
    @State private var status = "Checking Calendar access..."
    @State private var eventCount = 0

    private let eventStore = EKEventStore()

    var body: some View {
        VStack(spacing: 16) {
            Image(systemName: "calendar")
                .font(.system(size: 42))

            Text("Kaizen Calendar Reader")
                .font(.title2)
                .bold()

            Text(status)
                .multilineTextAlignment(.center)

            if eventCount > 0 {
                Text("\(eventCount) events found")
            }
        }
        .padding(40)
        .frame(minWidth: 350, minHeight: 220)
        .onAppear {
            // Run as a background utility without showing a window.
            NSApp.setActivationPolicy(.accessory)

            DispatchQueue.main.async {
                NSApp.windows.forEach { window in
                    window.orderOut(nil)
                }
            }
        }
        .task {
            await loadEvents()
        }
    }

    @MainActor
    private func finish(with result: [String: Any]) {
        do {
            let data = try JSONSerialization.data(
                withJSONObject: result,
                options: [.prettyPrinted, .sortedKeys]
            )

            if let index = CommandLine.arguments.firstIndex(of: "--output"),
               CommandLine.arguments.indices.contains(index + 1) {

                let outputPath = CommandLine.arguments[index + 1]
                let outputURL = URL(fileURLWithPath: outputPath)

                try data.write(to: outputURL, options: .atomic)
            } else {
                // Preserve Terminal output for manual testing.
                if let json = String(data: data, encoding: .utf8) {
                    print(json)
                    fflush(stdout)
                }
            }

            DispatchQueue.main.async {
                NSApp.terminate(nil)
            }

        } catch {
            status = "Could not save Calendar results: \(error.localizedDescription)"
            print("Calendar output error: \(error)")
        }
    }

    @MainActor
    private func loadEvents() async {
        do {
            let granted: Bool

            if #available(macOS 14.0, *) {
                granted = try await eventStore.requestFullAccessToEvents()
            } else {
                granted = await withCheckedContinuation { continuation in
                    eventStore.requestAccess(to: .event) { granted, error in
                        if let error {
                            print("Calendar permission error: \(error)")
                        }
                        continuation.resume(returning: granted)
                    }
                }
            }

            guard granted else {
                status = "Calendar access was not granted."

                finish(with: [
                    "success": false,
                    "error": "Calendar access was not granted."
                ])
                return
            }

            let calendar = Calendar.current
            let startDate = calendar.startOfDay(for: Date())

            guard let endDate = calendar.date(
                byAdding: .day,
                value: 30,
                to: startDate
            ) else {
                throw NSError(
                    domain: "KaizenCalendar",
                    code: 1,
                    userInfo: [
                        NSLocalizedDescriptionKey: "Could not calculate sync window."
                    ]
                )
            }

            let predicate = eventStore.predicateForEvents(
                withStart: startDate,
                end: endDate,
                calendars: nil
            )

            let events = eventStore.events(matching: predicate)
            let formatter = ISO8601DateFormatter()

            let availableCalendars = eventStore.calendars(for: .event).map { calendar in
                [
                    "calendarIdentifier": calendar.calendarIdentifier,
                    "calendarTitle": calendar.title,
                    "calendarSource": calendar.source.sourceType == .local
                        ? "On My Mac"
                        : calendar.source.title,
                    "calendarSourceType": calendar.source.sourceType.rawValue
                ] as [String: Any]
            }

            let eventData: [[String: Any]] = events.map { event in
                [
                    "eventIdentifier": event.eventIdentifier ?? "",
                    "calendarIdentifier": event.calendar.calendarIdentifier,
                    "title": event.title ?? "Untitled Event",
                    "startDate": formatter.string(from: event.startDate),
                    "endDate": formatter.string(from: event.endDate),
                    "isAllDay": event.isAllDay,
                    "calendarTitle": event.calendar.title,
                    "location": event.location ?? "",
                    "notes": event.notes ?? ""
                ]
            }

            eventCount = events.count
            status = "Calendar access successful."

            finish(with: [
                "success": true,
                "syncWindowDays": 30,
                "eventCount": eventData.count,
                "events": eventData,
                "calendars": availableCalendars,
            ])

        } catch {
            status = "Calendar error: \(error.localizedDescription)"

            finish(with: [
                "success": false,
                "error": error.localizedDescription
            ])
        }
    }
}
