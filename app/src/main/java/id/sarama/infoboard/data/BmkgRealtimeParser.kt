package id.sarama.infoboard.data

import org.json.JSONObject

internal object BmkgRealtimeParser {
    fun parse(html: String): JSONObject {
        parseFromTable(html)?.let { return it }
        return parseFromPlainText(html) ?: JSONObject()
    }

    private fun parseFromTable(html: String): JSONObject? {
        val rowRegex = Regex("(?is)<tr[^>]*>(.*?)</tr>")
        val cellRegex = Regex("(?is)<t[dh][^>]*>(.*?)</t[dh]>")
        for (row in rowRegex.findAll(html)) {
            val cells = cellRegex.findAll(row.groupValues[1])
                .map { BmkgTextParsers.decodeHtmlText(it.groupValues[1]) }
                .map { it.replace(Regex("\\s+"), " ").trim() }
                .filter { it.isNotBlank() }
                .toList()
            parseCells(cells)?.let { return it }
        }
        return null
    }

    private fun parseCells(cells: List<String>): JSONObject? {
        if (cells.size < 5) return null
        val cleaned = cells.map { it.trim() }
            .filter {
                it.isNotBlank() &&
                    !it.equals("Lihat", ignoreCase = true) &&
                    !it.equals("Detail", ignoreCase = true) &&
                    it != "#"
            }
            .toMutableList()
        if (cleaned.isNotEmpty() && cleaned.first().matches(Regex("\\d{1,3}"))) cleaned.removeAt(0)
        return parseText(cleaned.joinToString(" "))
    }

    private fun parseFromPlainText(html: String): JSONObject? {
        val plain = BmkgTextParsers.decodeHtmlText(
            html.replace(Regex("(?is)<script[^>]*>.*?</script>"), " ")
                .replace(Regex("(?is)<style[^>]*>.*?</style>"), " ")
                .replace(Regex("(?is)</t[dh]>"), "\n")
                .replace(Regex("(?is)</tr>"), "\n")
                .replace(Regex("(?is)<br\\s*/?>"), "\n")
                .replace(Regex("(?is)<[^>]+>"), " ")
        )
        val lines = plain.lines()
            .map { it.replace(Regex("\\s+"), " ").trim() }
            .filter { it.isNotBlank() }
        val start = lines.indexOfFirst { it.contains("200 Gempa Bumi Real-time", ignoreCase = true) }
        var i = if (start >= 0) start else 0
        while (i < lines.size) {
            if (lines[i].matches(Regex("\\d{1,3}"))) {
                val chunk = mutableListOf<String>()
                var j = i + 1
                while (j < lines.size && !lines[j].matches(Regex("\\d{1,3}")) && chunk.size < 12) {
                    chunk += lines[j]
                    j++
                }
                parseText(chunk.joinToString(" "))?.let { return it }
                i = j
            } else {
                i++
            }
        }
        return parseText(plain)
    }

    private fun parseText(text: String): JSONObject? {
        val normalized = text.replace(Regex("\\s+"), " ").trim()
        if (normalized.isBlank()) return null
        val pattern = Regex(
            "(\\d{1,2}\\s+[A-Za-zÀ-ÿ]+\\s+\\d{4})\\s+" +
                "(\\d{2}[.:]\\d{2}[.:]\\d{2}\\s*WIB)\\s+" +
                "([0-9]+(?:[,.][0-9]+)?)\\s+" +
                "([0-9]+(?:[,.][0-9]+)?\\s*[Kk]m)\\s+" +
                "([0-9]+(?:[,.][0-9]+)?\\s*(?:LS|LU)\\s*[-–]\\s*[0-9]+(?:[,.][0-9]+)?\\s*(?:BT|BB))\\s+" +
                "(.+?)(?:\\s+[–-]\\s+|\\s+Lihat\\b|$)",
            setOf(RegexOption.IGNORE_CASE, RegexOption.DOT_MATCHES_ALL)
        )
        val match = pattern.find(normalized) ?: return null
        val date = match.groupValues[1].trim()
        val time = match.groupValues[2].trim().replace('.', ':')
        val magnitude = match.groupValues[3].trim().replace(',', '.')
        val depth = match.groupValues[4].trim().replace("km", "Km", ignoreCase = true)
        val rawCoordinate = match.groupValues[5].trim().replace(Regex("\\s*[-–]\\s*"), "-")
        val region = match.groupValues[6]
            .replace(Regex("\\s+Lihat.*$", RegexOption.IGNORE_CASE), "")
            .replace(Regex("\\s+[–-]\\s*$"), "")
            .trim()
        if (date.isBlank() || time.isBlank() || magnitude.isBlank() || region.isBlank()) return null
        return JSONObject()
            .put("Tanggal", date)
            .put("Jam", time)
            .put("DateTime", BmkgTextParsers.bmkgRealtimeDateTimeIso(date, time))
            .put("Magnitude", magnitude)
            .put("Kedalaman", depth)
            .put("Coordinates", BmkgTextParsers.bmkgCoordinateToDecimal(rawCoordinate).ifBlank { rawCoordinate })
            .put("Koordinat", rawCoordinate)
            .put("Wilayah", region)
            .put("Potensi", "Aktivitas gempa real-time BMKG. Parameter awal dapat berubah setelah analisis seismologi.")
            .put("Dirasakan", "")
            .put("Shakemap", "")
    }
}
