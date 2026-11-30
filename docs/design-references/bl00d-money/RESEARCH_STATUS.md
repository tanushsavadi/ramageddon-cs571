# Live interaction findings

| Area | Verified in browser or its delivered frontend |
| --- | --- |
| Rendering | High-DPI Canvas 2D graph with separate HTML controls and dossier. D3 zoom state is shared across the modes. The inline application contains force simulation, canvas hit-testing, and cubic animation code. REA independently inventoried 1,143 DOM nodes, 800 accessibility nodes and three in-scope scripts. |
| Layout | The initial simulation uses links, charge and collision, then lays out the same records in several modes. Clusters places records in category spirals. Flow uses typed columns. Holdings uses owner and company lanes. Orbit fans direct neighbors by type and relaxes label overlaps. |
| Camera | Wheel/pan and dedicated zoom controls change a D3 transform. Zoom-in multiplied the observed scale by 1.5. The overview slowly rotates, approaching 0.49°/s from the inline code. On hover the observed angle held at 11.4° for 600 ms and resumed after pointer exit. Rotation is disabled when reduced motion is requested. |
| Hover and edges | Hover stops the rotation, emphasizes the local neighborhood and reveals names and values where available. An edge can open details with its status, date and source context. |
| Search | Slash focuses search. Typing `black` matched names and related role text. Prefix results are ranked before degree-based matches in a type-grouped result list, with an upper limit of 24. Enter opens the first match. Escape closes the active search or focus. |
| Selection and URL | Selecting BlackRock moved to Orbit, changed the breadcrumb and replaced the right overview with a contextual dossier. Direct neighbors retained full opacity, second-hop nodes were muted, and the remainder became faint. The hash became `#blackrock`. Escape restored the root URL. Hashes also open the corresponding dossier on mobile. |
| Motion | The delivered code uses cubic transitions, commonly 1.3 s during layout morphing. Rails and header CSS report a 1.4 s transition on the default page. Selection motion preserves world identity through recorded node positions. |
| Navigation | Desktop exposes case files and filters, top-level Map, Index, About and Submit, and lower Network, Orbit, Clusters, Flow and Holdings. Selecting the Owners case opened its right-side case file and switched to Holdings while retaining the entity hash. Index opened a sortable entity directory with type, entity, largest value and link columns. Returning to Map restored the case dossier. Timeline was visibly disabled. |
| Mobile and keyboard | At 390 px a distinct scrolling narrative and directory replaces desktop controls. Mobile search opened a full-page dossier and used the same entity hash. Source puts the mobile breakpoint at 760 px and an intermediate sheet/control treatment through 900 px. Desktop canvas is one accessible image; the search and DOM controls offer keyboard paths to records. |

```mermaid
stateDiagram-v2
  [*] --> Overview
  Overview --> Neighborhood: Search result or node selection
  Overview --> Neighborhood: Direct entity hash
  Neighborhood --> Overview: Close or Escape
  Overview --> Reconfigured: Choose another map mode
  Reconfigured --> Neighborhood: Select a record
  Neighborhood --> Dossier: Inspect connected record
  Dossier --> Neighborhood: Return to entity context
```

The graph and representative focus were observed on the public URL. REA metadata was collected passively over an isolated loopback Chrome debugging session, with page-text capture, storage content and script retention off. Chrome DevTools checked computed styles and the presence of rendering features in the delivered script, and Playwright exercised visible controls and captured matched frames. Asset dimensions in the two desktop checks agreed on the rails and header. An analytics beacon was blocked by the reference page’s CSP in one Chrome run. The research did not induce a production error or verify site-wide empty states, every case file, every deep navigation path, all keyboard controls, or mobile layout across all mobile engines. Browser Back semantics beyond direct hash navigation and Escape for the reference remain unverified.

No official source repository and reuse license could be verified. The adaptation uses original code and data from RAMageddon.

[Live reference](https://bl00d.money/) · [REA browser observation guide](https://github.com/morluto/rea/blob/14b4d1f7ad8ede0c4c8e162e6ab55e2a09e2a6e0/docs/guides/web/browser-observation.md)
