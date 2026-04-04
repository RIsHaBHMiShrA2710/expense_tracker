package com.rishabh.expense_tracker.services;

import com.rishabh.expense_tracker.model.Transaction;
import com.rishabh.expense_tracker.repo.UserRepo;
import com.rishabh.expense_tracker.model.User;
import com.rishabh.expense_tracker.model.RawEmail;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.RestTemplate;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.ZonedDateTime;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeFormatterBuilder;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Service
@RequiredArgsConstructor
public class GmailService {

    private final RestTemplate restTemplate = new RestTemplate();
    private final UserRepo userRepo;

    // Max results 500 for better throughput
    private static final String GMAIL_LIST_URL = "https://www.googleapis.com/gmail/v1/users/me/messages?q={query}&maxResults=500";

    private static final String MESSAGE_API_URL = "https://gmail.googleapis.com/gmail/v1/users/me/messages/{id}?format=metadata&metadataHeaders=Subject&metadataHeaders=From&metadataHeaders=Date";

    // HDFC Specific Patterns
    private static final Pattern HDFC_AMOUNT_PATTERN = Pattern.compile("Rs\\.?([0-9,]+\\.[0-9]{2})");
    private static final Pattern HDFC_TXN_TYPE_PATTERN = Pattern.compile("(debited|credited)",
            Pattern.CASE_INSENSITIVE);

    // Updated to match "to VPA" (debit) AND "by VPA" (credit)
    private static final Pattern HDFC_MERCHANT_PATTERN = Pattern.compile("(?:to|by) VPA\\s+(.*?)\\s+on");
    private static final Pattern HDFC_DATE_PATTERN = Pattern.compile("on\\s+(\\d{2}-\\d{2}-\\d{2})");
    private static final Pattern VPA_NAME_SPLIT = Pattern.compile("([\\w.-]+@[\\w.-]+)\\s+(.*)");

    private static final DateTimeFormatter HDFC_DATE_FORMATTER = new DateTimeFormatterBuilder()
            .parseCaseInsensitive()
            .appendPattern("dd-MM-yy")
            .toFormatter(Locale.ENGLISH);

    public List<String> fetchRelevantMessageIds(User user, String timeRange) {
        String accessToken = refreshIfNeeded(user);

        HttpHeaders headers = new HttpHeaders();
        headers.setBearerAuth(accessToken);

        HttpEntity<Void> request = new HttpEntity<>(headers);

        // Date Query Logic
        String dateQuery = "";
        LocalDate now = LocalDate.now();
        if ("1M".equalsIgnoreCase(timeRange)) {
            dateQuery = " after:" + now.minusMonths(1).toString().replace("-", "/");
        } else if ("1Y".equalsIgnoreCase(timeRange)) {
            dateQuery = " after:" + now.minusYears(1).toString().replace("-", "/");
        }

        // Updated Query: Looks for "UPI" anywhere + HDFC sender + debited/credited
        // keywords
        String queryParam = "from:alerts@hdfcbank.net \"UPI\" (debited OR credited)" + dateQuery;

        List<String> allMessageIds = new ArrayList<>();
        String pageToken = null;

        // Pagination Loop
        do {
            String url = GMAIL_LIST_URL;
            if (pageToken != null) {
                url += "&pageToken=" + pageToken;
            }

            ResponseEntity<Map> response = restTemplate.exchange(
                    url, HttpMethod.GET, request, Map.class, queryParam);

            Map<String, Object> body = response.getBody();
            if (body == null)
                break;

            List<Map<String, String>> messages = (List<Map<String, String>>) body.get("messages");
            if (messages != null) {
                for (Map<String, String> msg : messages) {
                    allMessageIds.add(msg.get("id"));
                }
            }
            pageToken = (String) body.get("nextPageToken");

        } while (pageToken != null);

        return allMessageIds;
    }

    public RawEmail fetchEmailContent(User user, String messageId) {
        Map<String, Object> emailData = fetchEmailData(user, messageId);
        return buildRawEmail(user, messageId, emailData);
    }

    public Transaction parseTransaction(RawEmail raw, Map<String, Object> emailData) {
        List<Map<String, String>> headers = (List<Map<String, String>>) ((Map<String, Object>) emailData.get("payload"))
                .get("headers");

        String from = getHeader(headers, "From");
        String dateHeader = getHeader(headers, "Date");

        Transaction txn = null;

        if (from != null && from.contains("hdfcbank.net")) {
            String snippet = (String) emailData.get("snippet");
            if (snippet != null) {
                snippet = snippet.replace("&#39;", "'").replace("&amp;", "&");
                txn = parseHdfcUpiTransaction(snippet, raw, dateHeader);
            }
        }

        if (txn != null && raw.getUser() != null) {
            txn.setUser(raw.getUser());
        }

        return txn;
    }

    private Transaction parseHdfcUpiTransaction(String snippet, RawEmail raw, String dateHeader) {
        Matcher amountMatch = HDFC_AMOUNT_PATTERN.matcher(snippet);
        if (!amountMatch.find())
            return null;
        BigDecimal amount = new BigDecimal(amountMatch.group(1).replace(",", ""));

        Matcher txnTypeMatch = HDFC_TXN_TYPE_PATTERN.matcher(snippet);
        boolean isDebit = txnTypeMatch.find() && "debited".equalsIgnoreCase(txnTypeMatch.group(1));

        if (!isDebit) {
            amount = amount.negate();
        }

        Matcher merchantMatch = HDFC_MERCHANT_PATTERN.matcher(snippet);
        String rawMerchant = merchantMatch.find() ? merchantMatch.group(1).trim() : "Unknown";

        MerchantInfo merchantInfo = cleanMerchantAndClassify(rawMerchant);

        LocalDateTime txnDate;
        Matcher dateMatch = HDFC_DATE_PATTERN.matcher(snippet);
        if (dateMatch.find()) {
            try {
                LocalDate date = LocalDate.parse(dateMatch.group(1), HDFC_DATE_FORMATTER);
                txnDate = date.atTime(LocalTime.now());
            } catch (Exception e) {
                txnDate = parseHeaderDate(dateHeader);
            }
        } else {
            txnDate = parseHeaderDate(dateHeader);
        }

        Transaction txn = new Transaction();
        txn.setAmount(amount);
        txn.setMerchant(merchantInfo.cleanName);
        txn.setTransactionDate(txnDate);
        txn.setSource("hdfc_email");
        txn.setRawSourceId(raw.getMessageId());
        txn.setCategory(merchantInfo.type);

        return txn;
    }

    private record MerchantInfo(String cleanName, String type) {
    }

    private MerchantInfo cleanMerchantAndClassify(String rawMerchant) {
        Matcher matcher = VPA_NAME_SPLIT.matcher(rawMerchant);
        if (matcher.find()) {
            String vpa = matcher.group(1);
            String name = matcher.group(2).trim();
            boolean isPersonal = vpa.matches("^[0-9]{10}@.*");
            String type = isPersonal ? "PERSONAL" : "MERCHANT";
            if (name.isEmpty())
                name = vpa;
            return new MerchantInfo(name, type);
        }
        return new MerchantInfo(rawMerchant, "UNKNOWN");
    }

    private LocalDateTime parseHeaderDate(String dateHeader) {
        try {
            ZonedDateTime zdt = ZonedDateTime.parse(dateHeader, DateTimeFormatter.RFC_1123_DATE_TIME);
            return zdt.toLocalDateTime();
        } catch (Exception e) {
            return LocalDateTime.now();
        }
    }

    private String getHeader(List<Map<String, String>> headers, String name) {
        if (headers == null)
            return "";
        return headers.stream()
                .filter(h -> h.get("name").equalsIgnoreCase(name))
                .findFirst()
                .map(h -> h.get("value"))
                .orElse("");
    }

    private String refreshIfNeeded(User user) {
        if (user.getGoogleAccessToken() != null) {
            return user.getGoogleAccessToken();
        }
        if (user.getGoogleRefreshToken() == null) {
            throw new RuntimeException("No Google refresh token found. Re-login using Google OAuth.");
        }

        String tokenUri = "https://oauth2.googleapis.com/token";
        HttpHeaders headers = new HttpHeaders();
        headers.add("Content-Type", "application/x-www-form-urlencoded");

        MultiValueMap<String, String> params = new LinkedMultiValueMap<>();
        params.add("client_id", System.getenv("GOOGLE_CLIENT_ID"));
        params.add("client_secret", System.getenv("GOOGLE_CLIENT_SECRET"));
        params.add("grant_type", "refresh_token");
        params.add("refresh_token", user.getGoogleRefreshToken());

        ResponseEntity<Map> response = restTemplate.postForEntity(tokenUri, new HttpEntity<>(params, headers),
                Map.class);
        Map body = response.getBody();
        String newAccessToken = (String) body.get("access_token");

        if (newAccessToken == null)
            throw new RuntimeException("Failed to refresh token: " + body);

        user.setGoogleAccessToken(newAccessToken);
        userRepo.save(user);
        return newAccessToken;
    }

    public RawEmail buildRawEmail(User user, String messageId, Map<String, Object> emailData) {
        RawEmail rawEmail = new RawEmail();
        rawEmail.setMessageId(messageId);
        rawEmail.setUser(user);
        rawEmail.setParsed(false);
        rawEmail.setEmailDate(LocalDateTime.now());

        if (emailData != null) {
            if (emailData.containsKey("snippet")) {
                rawEmail.setSnippet((String) emailData.get("snippet"));
            }
            if (emailData.containsKey("payload")) {
                Map<String, Object> payload = (Map<String, Object>) emailData.get("payload");
                if (payload.containsKey("headers")) {
                    List<Map<String, String>> headers = (List<Map<String, String>>) payload.get("headers");
                    rawEmail.setSubject(getHeader(headers, "Subject"));
                    rawEmail.setFromEmail(getHeader(headers, "From"));
                }
            }
        }
        return rawEmail;
    }

    public Map<String, Object> fetchEmailData(User user, String messageId) {
        String accessToken = refreshIfNeeded(user);
        HttpHeaders headers = new HttpHeaders();
        headers.setBearerAuth(accessToken);
        HttpEntity<Void> request = new HttpEntity<>(headers);
        ResponseEntity<Map> response = restTemplate.exchange(MESSAGE_API_URL, HttpMethod.GET, request, Map.class,
                messageId);
        return response.getBody();
    }
}