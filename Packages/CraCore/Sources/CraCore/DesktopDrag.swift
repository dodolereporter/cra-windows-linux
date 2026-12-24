#if canImport(CoreGraphics)
import CoreGraphics
#endif
import Foundation

/// A drag in the sidebar on Windows and Linux. The Mac's list resolves it on AppKit's rows (SpaceListView.resolve); there
/// the interface draws the rows, so it decides as the pointer moves (desktop/ui/src/drop.ts), and `samples` hold it to this.
public enum DesktopDrag {
    public enum Kind: String, Codable, Sendable, CaseIterable { case tab, split, folder }

    /// The row under the pointer.
    public struct Row: Codable, Equatable, Sendable {
        public var kind: Kind
        /// Its place in its list.
        public var index: Int
        /// A folder that shows what it holds.
        public var open = false
        public var panes = 1
        /// A live folder, or a row in one: it fills itself.
        public var live = false
        /// A Tidy Tabs group.
        public var tidy = false
        /// One of the dragged rows, or in one of them.
        public var own = false
        /// A folder whose first row is the dragged one.
        public var first = false

        public init(_ kind: Kind, index: Int = 3, open: Bool = false, panes: Int = 1, live: Bool = false, tidy: Bool = false, own: Bool = false, first: Bool = false) {
            (self.kind, self.index, self.open, self.panes, self.live, self.tidy, self.own, self.first) = (kind, index, open, panes, live, tidy, own, first)
        }
    }

    /// What the pointer carries.
    public struct Carried: Codable, Equatable, Sendable {
        /// `rows`: a folder or a split is among them. `link`: from a page or another program.
        public enum What: String, Codable, Sendable, CaseIterable { case tabs, rows, link }
        public var what: What
        public var count = 1
        /// Its place in the list of the row under the pointer, when it comes from there.
        public var at: Int?
        /// A folder; and a Tidy Tabs group.
        public var folder = false
        public var tidy = false

        public init(_ what: What, count: Int = 1, at: Int? = nil, folder: Bool = false, tidy: Bool = false) {
            (self.what, self.count, self.at, self.folder, self.tidy) = (what, count, at, folder, tidy)
        }
    }

    public enum Place: String, Codable, Sendable {
        case before, after
        /// In the folder or the split.
        case into
        /// First in the open folder, under its name.
        case top
        /// Side by side with the tab.
        case split
    }

    public struct Landing: Equatable, Sendable {
        /// Nil: letting go changes nothing.
        public var place: Place?
        /// The pointer is on a tab's middle, where a rest makes a split (SidebarSplitHold).
        public var holds = false
    }

    /// `share`: how far down the row the pointer is. `rested`: it has been on its middle for SidebarSplitHold's wait.
    /// `limit`: SplitPaneLimit's. `cards`: "Open folders on cards", where a group goes into a group (GroupNesting).
    public static func landing(_ carried: Carried, over row: Row, share: Double, rested: Bool = false, limit: Int = SplitPaneLimit.arc, cards: Bool = false) -> Landing {
        guard !row.own else { return Landing() }
        let middle = (0.25..<0.75).contains(share), half: Place = share < 0.5 ? .before : .after
        var out = Landing()
        switch row.kind {
        case .folder: out.place = middle ? .into : share < 0.25 ? .before : row.open ? .top : .after
        case .tab where middle && carried.what == .tabs && !row.live && SplitDropPicks.fit(carried.count, into: 1, limit: limit):
            out = Landing(place: rested ? .split : half, holds: true)
        case .split where middle && carried.what == .tabs: out.place = SplitDropPicks.fit(carried.count, into: row.panes, limit: limit) ? .into : nil
        default: out.place = middle && carried.what == .link ? nil : half
        }
        // Next to itself.
        if carried.count == 1, let at = carried.at, out.place == .before && (row.index == at || row.index == at + 1) || out.place == .after && (row.index + 1 == at || row.index == at) { out.place = nil }
        if carried.count == 1, row.first, out.place == .top { out.place = nil }
        let goesIn = out.place == .into || out.place == .top
        if row.live, goesIn || row.kind != .folder && carried.at == nil { out.place = nil }
        if cards, goesIn, row.kind == .folder, carried.tidy || row.tidy && carried.folder { out.place = nil }
        return out
    }

    // MARK: What the interface is told

    /// Seconds and points.
    static var numbers: [String: Any] {
        [
            "hold": SidebarSplitHold.delay,
            "edge": ["inner": Double(SidebarEdgeDrag.inner), "outer": Double(SidebarEdgeDrag.outer), "delay": SidebarEdgeDrag.delay],
            "float": ["lift": Double(SidebarDragGap.lift), "opacity": Double(SidebarDragGap.opacity), "less": Double(40 - SidebarDragGap.floatingHeight(row: 40))],
            "stack": ["fold": SidebarDragGap.foldAfter, "step": Double(SidebarDragGap.stackStep), "badge": Double(SidebarDragGap.badgeHeight), "out": Double(SidebarDragGap.badgeOut)],
            "link": Double(SplitDropProposal.linkEdgeBand),
        ]
    }

    /// Every one of `carried` over every one of `rows`, at each of `shares` down it, at once and rested on cards: a letter for
    /// where it lands (before, after, into, top, split; "-": nowhere), a capital where a rest makes a split.
    static var samples: [String: Any] {
        let rows = [Row(.tab), .init(.tab, live: true), .init(.tab, own: true), .init(.split, panes: 2), .init(.split, panes: 4), .init(.folder), .init(.folder, open: true),
                    .init(.folder, open: true, live: true), .init(.folder, open: true, tidy: true), .init(.folder, open: true, first: true)]
        let carried = [Carried(.tabs), .init(.tabs, at: 2), .init(.tabs, at: 3), .init(.tabs, at: 4), .init(.tabs, count: 3), .init(.tabs, count: 5, at: 3), .init(.rows, folder: true),
                       .init(.rows, folder: true, tidy: true), .init(.rows, count: 2), .init(.link)]
        let shares = [0.1, 0.25, 0.4, 0.6, 0.75, 0.9]
        let lands = carried.map { c in rows.map { r in
            shares.flatMap { share in [false, true].map { late -> String in
                let landing = landing(c, over: r, share: share, rested: late, cards: late), letter = landing.place.map { String($0.rawValue.first!) } ?? "-"
                return landing.holds ? letter.uppercased() : letter
            } }.joined()
        } }
        return ["carried": carried.map(told), "rows": rows.map(told), "shares": shares, "lands": lands]
    }

    private static func told(_ value: some Encodable) -> Any {
        (try? JSONSerialization.jsonObject(with: JSONEncoder().encode(value))) ?? NSNull()
    }
}
