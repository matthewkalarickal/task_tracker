
import Foundation
import EventKit

let eventStore = EKEventStore()

func output(_ value: [String: Any]) {
    guard
        let data = try? JSONSerialization.data(
            withJSONObject: value,
            options: [.prettyPrinted, .sortedKeys]
        ),
        let json = String(data: data, encoding: .utf8)
    else {
        fputs("Failed to serialize JSON\n", stderr)
        exit(1)
    }

    print(json)
}


func requestCalendarAccess() async -> Bool {
    let status = EKEventStore.authorizationStatus(for: .event)

    switch status {
        case .notDetermined:
            fputs("Calendar status: NOT DETERMINED\n", stderr)
        case .restricted:
            fputs("Calendar status: RESTRICTED\n", stderr)
        case .denied:
            fputs("Calendar status: DENIED\n", stderr)
        case .authorized:
            fputs("Calendar status: AUTHORIZED (legacy)\n", stderr)
        case .fullAccess:
            fputs("Calendar status: FULL ACCESS\n", stderr)
        case .writeOnly:
            fputs("Calendar status: WRITE ONLY\n", stderr)
        @unknown default:
            fputs("Calendar status: UNKNOWN\n", stderr)
        }

    fputs("Initial authorization status: \(status)\n", stderr)
    fputs("Initial authorization raw value: \(status.rawValue)\n", stderr)

    do {
        if #available(macOS 14.0, *) {
            let granted = try await eventStore.requestFullAccessToEvents()

            let updatedStatus = EKEventStore.authorizationStatus(for: .event)
            fputs("Full access request returned: \(granted)\n", stderr)
            fputs("Updated authorization status: \(updatedStatus)\n", stderr)
            fputs("Updated authorization raw value: \(updatedStatus.rawValue)\n", stderr)

            return granted
        } else {
            return await withCheckedContinuation { continuation in
                eventStore.requestAccess(to: .event) { granted, error in
                    fputs("Legacy access request returned: \(granted)\n", stderr)

                    if let error {
                        fputs("Permission error: \(error)\n", stderr)
                    }

                    continuation.resume(returning: granted)
                }
            }
        }
    } catch {
        fputs("Calendar permission error: \(error)\n", stderr)
        return false
    }
}


func run() async {
    let granted = await requestCalendarAccess()

    guard granted else {
        output([
            "success": false,
            "error": "Calendar access was not granted."
        ])
        exit(1)
    }

    let calendar = Calendar.current
    let startDate = calendar.startOfDay(for: Date())

    guard let endDate = calendar.date(
        byAdding: .day,
        value: 30,
        to: startDate
    ) else {
        output([
            "success": false,
            "error": "Could not calculate sync window."
        ])
        exit(1)
    }

    let predicate = eventStore.predicateForEvents(
        withStart: startDate,
        end: endDate,
        calendars: nil
    )

    let events = eventStore.events(matching: predicate)

    let formatter = ISO8601DateFormatter()

    let eventData: [[String: Any]] = events.map { event in
        [
            "eventIdentifier": event.eventIdentifier ?? "",
            "title": event.title ?? "Untitled Event",
            "startDate": formatter.string(from: event.startDate),
            "endDate": formatter.string(from: event.endDate),
            "isAllDay": event.isAllDay,
            "calendarTitle": event.calendar.title,
            "location": event.location ?? "",
            "notes": event.notes ?? ""
        ]
    }

    output([
        "success": true,
        "syncWindowDays": 30,
        "eventCount": eventData.count,
        "events": eventData
    ])
}

Task {
    await run()
    exit(0)
}

dispatchMain()
