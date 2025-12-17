// Хранение каналов в localStorage
const STORAGE_KEY = "telegram_channels";
let selectedDeleteChannelId = null;
let selectedEditChannelId = null;
const DEFAULT_CHANNELS = [
  {
    id: "channelID_1",
    name: "Telegram Новости",
    url: "https://t.me/telegram",
    addedAt: "2024-12-10T09:00:00Z",
  },
  {
    id: "channelID_2",
    name: "Блог разработчиков",
    url: "https://t.me/telegram_ru",
    addedAt: "2024-12-09T15:20:00Z",
  },
  {
    id: "channelID_3",
    name: "Telegram Поддержка",
    url: "https://t.me/TelegramRU",
    addedAt: "2024-12-08T12:10:00Z",
  },
  {
    id: "channelID_4",
    name: "TGStat Аналитика",
    url: "https://t.me/tgstat_ru",
    addedAt: "2024-12-07T10:00:00Z",
  },
  {
    id: "channelID_5",
    name: "Маркетинг в TG",
    url: "https://t.me/marketing",
    addedAt: "2024-12-06T08:45:00Z",
  },
];

// Инициализация при загрузке страницы
$(document).ready(function () {
  initializeApp();
});

function initializeApp() {
  initializeTable();
  setupEventListeners();
  initializeQRCode();
}

// Нормализация номеров каналов (пересчет по порядку)
function normalizeChannelNumbers(channels) {
  return channels.map((channel, index) => {
    return {
      ...channel,
      number: (index + 1).toString(),
    };
  });
}

// Базовый набор каналов для первичной инициализации
function getDefaultChannels() {
  return DEFAULT_CHANNELS.map((channel, index) => ({
    ...channel,
    id: channel.id || `channelID_${index + 1}`,
  }));
}

// Инициализация таблицы bootstrap-table
function initializeTable() {
  let channels = getStoredChannels();

  // Если список пуст, подставляем предустановленные каналы
  if (!channels || channels.length === 0) {
    channels = getDefaultChannels();
  }
  // Добавляем уникальные ID к каналам, если их нет
  channels.forEach((channel, index) => {
    if (!channel.id) {
      channel.id = "channel_" + Date.now() + "_" + index;
    }
  });

  // Нормализуем номера каналов (пересчитываем по порядку)
  channels = normalizeChannelNumbers(channels);
  saveChannels(channels);

  $("#channelsTable").bootstrapTable({
    data: channels,
    search: true,
    searchSelector: "#channelSearch",
    onRefresh: function () {
      refreshTable();
    },
  });
  refreshTable();
}

// Обновление таблицы
function refreshTable() {
  let channels = getStoredChannels();
  // Убеждаемся, что у всех каналов есть ID
  channels.forEach((channel, index) => {
    if (!channel.id) {
      channel.id = "channel_" + Date.now() + "_" + index;
    }
  });

  // Нормализуем номера каналов (пересчитываем по порядку)
  channels = normalizeChannelNumbers(channels);
  saveChannels(channels);

  $("#channelsTable").bootstrapTable("load", channels);
}

// Получение каналов из localStorage
function getStoredChannels() {
  const stored = localStorage.getItem(STORAGE_KEY);
  return stored ? JSON.parse(stored) : [];
}

// Сохранение каналов в localStorage
function saveChannels(channels) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(channels));
}

// Форматтеры для таблицы
function iconFormatter(value, row, index) {
  const channelIcon = row.name ? row.name.charAt(0).toUpperCase() : "T";
  return `<div class="channel-icon-table">${channelIcon}</div>`;
}

function urlFormatter(value, row, index) {
  return `<a href="${escapeHtml(
    value
  )}" target="_blank" class="channel-link">${escapeHtml(value)}</a>`;
}

function dateFormatter(value, row, index) {
  if (!value) return "-";
  const date = new Date(value);
  return date.toLocaleDateString("ru-RU", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function actionsFormatter(value, row, index) {
  return `
        <div class="dropdown d-flex justify-content-center">
            <button class="btn btn-link text-secondary p-1 action-menu-toggle d-inline-flex align-items-center justify-content-center" type="button" data-bs-toggle="dropdown" aria-expanded="false">
                <span class="bi bi-three-dots-vertical" aria-hidden="true">⋮</span>
            </button>
            <ul class="dropdown-menu dropdown-menu-end">
                <li>
                    <button class="dropdown-item edit-channel" data-id="${row.id}">Редактировать</button>
                </li>
                <li>
                    <button class="dropdown-item text-danger delete-channel" data-id="${row.id}">Удалить</button>
                </li>
            </ul>
        </div>
    `;
}

// Экранирование HTML
function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

// Настройка обработчиков событий
function setupEventListeners() {
  // Кнопка добавления канала
  $("#addChannelBtn").on("click", openAddChannelModal);

  // Экспорт каналов
  $("#exportChannelsBtn").on("click", exportChannels);

  // Импорт каналов
  $("#importChannelsBtn").on("click", function () {
    $("#importFileInput").click();
  });

  $("#importFileInput").on("change", function (e) {
    const file = e.target.files[0];
    if (file) {
      importChannels(file);
    }
    // Сбрасываем значение input, чтобы можно было выбрать тот же файл снова
    $(this).val("");
  });

  // Закрытие модального окна обрабатывается через Bootstrap события

  // Валидация при вводе названия канала

  // Сохранение канала
  $("#saveChannelBtn").on("click", saveChannel);

  // Удаление канала (делегирование событий через меню)
  $(document).on("click", ".delete-channel", function (e) {
    e.preventDefault();
    e.stopPropagation();
    const channelId = $(this).data("id");
    openDeleteModal(channelId);
  });

  // Редактирование канала
  $(document).on("click", ".edit-channel", function (e) {
    e.preventDefault();
    e.stopPropagation();
    const channelId = $(this).data("id");
    openEditChannelModal(channelId);
  });

  // Подтверждение удаления
  $("#confirmDeleteBtn").on("click", confirmDeleteChannel);

  // Сохранение изменений имени
  $("#saveEditChannelBtn").on("click", saveEditedChannel);

  // Очистка ошибок редактирования при вводе
  $("#editChannelName").on("input", function () {
    $("#editErrorMessage").hide().text("");
  });

  // Обработка закрытия модального окна Bootstrap
  $("#addChannelModal").on("hidden.bs.modal", function () {
    resetModal();
  });

  // Показ поля названия канала только при вводе текста
  $("#channelName").on("input keydown", function (e) {
    // Показываем секцию при первом нажатии клавиши или при вводе текста
    if (e.type === "keydown" && $("#channelNameSection").is(":hidden")) {
      $("#channelNameSection").slideDown(300);
      return;
    }

    const value = $(this).val().trim();
    if (value.length > 0) {
      // Показываем секцию только когда есть текст
      $("#channelNameSection").slideDown(300);
    } else {
      // Скрываем если поле пустое (но не при первом показе)
      if ($("#channelNameSection").is(":visible")) {
        $("#channelNameSection").slideUp(300);
      }
    }
    validateChannelForm();
  });

  // Скрываем поле при потере фокуса, если оно пустое
  $("#channelName").on("blur", function () {
    if ($(this).val().trim().length === 0) {
      $("#channelNameSection").slideUp(300);
    }
  });

  // Показываем инпут при клике на область QR-кода или инструкций (для удобства)
  $("#addChannelModal").on("shown.bs.modal", function () {
    // Добавляем обработчик нажатия клавиш для показа инпута
    $(document).on("keydown.addChannel", function (e) {
      // Показываем инпут при первом нажатии любой буквы или цифры
      if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
        if ($("#channelNameSection").is(":hidden")) {
          $("#channelNameSection").slideDown(300);
          $("#channelName").focus();
        }
      }
    });
  });

  // Удаляем обработчик при закрытии модального окна
  $("#addChannelModal").on("hidden.bs.modal", function () {
    $(document).off("keydown.addChannel");
  });

  // Сброс состояния модального окна удаления
  $("#confirmDeleteModal").on("hidden.bs.modal", function () {
    selectedDeleteChannelId = null;
    $("#confirmDeleteChannelName").text("-");
  });

  // Сброс состояния модального окна редактирования
  $("#editChannelModal").on("hidden.bs.modal", function () {
    selectedEditChannelId = null;
    $("#editChannelName").val("");
    $("#editErrorMessage").hide().text("");
  });
}

// Генерация номера канала (по порядку начиная с 1)
function generateChannelNumber() {
  const channels = getStoredChannels();
  if (channels.length === 0) {
    return 1; // Начинаем с 1
  }
  const numbers = channels
    .map((ch) => parseInt(ch.number) || 0)
    .filter((n) => n > 0);
  if (numbers.length === 0) {
    return 1;
  }
  const maxNumber = Math.max(...numbers);
  return maxNumber + 1;
}

// Открытие модального окна
function openAddChannelModal() {
  const channelNumber = generateChannelNumber();
  $("#channelNumber").text(channelNumber);
  const modal = new bootstrap.Modal(document.getElementById("addChannelModal"));
  modal.show();
  resetModal();
}

// Закрытие модального окна
function closeAddChannelModal() {
  const modal = bootstrap.Modal.getInstance(
    document.getElementById("addChannelModal")
  );
  if (modal) {
    modal.hide();
  }
  resetModal();
}

// Сброс состояния модального окна
function resetModal() {
  $("#errorMessage").hide();
  $("#channelName").val("");
  $("#saveChannelBtn").prop("disabled", true);
  $("#channelNameSection").hide();
  // Устанавливаем URL из QR.png
  $("#channelName").data("channelUrl", "https://t.me/s/telegram");
}

// Автоматическое заполнение URL из QR-кода при загрузке страницы
// QR.png содержит ссылку https://t.me/s/telegram
// Можно использовать эту ссылку по умолчанию или парсить из изображения
function initializeQRCode() {
  // Устанавливаем URL по умолчанию из QR.png
  // В реальном приложении можно распознать QR-код из изображения
  const defaultUrl = "https://t.me/s/telegram";
  $("#channelName").data("channelUrl", defaultUrl);
}

// Проверка валидности ссылки Telegram
function isValidTelegramLink(url) {
  try {
    const urlObj = new URL(url);
    return (
      urlObj.hostname === "t.me" ||
      urlObj.hostname === "telegram.me" ||
      urlObj.hostname.endsWith(".t.me") ||
      urlObj.hostname.endsWith(".telegram.me")
    );
  } catch {
    return false;
  }
}

// Извлечение названия канала из URL
function extractChannelName(url) {
  try {
    const urlObj = new URL(url);
    const pathParts = urlObj.pathname.split("/").filter((p) => p);
    if (pathParts.length > 0) {
      return pathParts[pathParts.length - 1].replace(/^@/, "");
    }
  } catch {
    return null;
  }
  return null;
}

// Валидация формы
function validateChannelForm() {
  const nameInput = $("#channelName");
  const saveBtn = $("#saveChannelBtn");
  const hasName = nameInput.val().trim().length > 0;
  // URL всегда доступен из QR.png
  const hasUrl = true;

  saveBtn.prop("disabled", !hasName);
}

// Сохранение канала
function saveChannel() {
  const nameInput = $("#channelName");
  const channelName = nameInput.val().trim();
  const channelUrl = nameInput.data("channelUrl") || "https://t.me/s/telegram";
  const channelNumber = $("#channelNumber").text();

  if (!channelName) {
    showError("Пожалуйста, введите название канала.");
    return;
  }

  const channels = getStoredChannels();
  const newChannel = {
    id: "channel_" + Date.now() + "_" + Math.random().toString(36).substr(2, 9),
    number: channelNumber,
    name: channelName,
    url: channelUrl,
    addedAt: new Date().toISOString(),
  };

  // Проверка на дубликаты по названию
  if (
    channels.some((ch) => ch.name.toLowerCase() === channelName.toLowerCase())
  ) {
    showError("Канал с таким названием уже добавлен.");
    return;
  }

  channels.push(newChannel);
  saveChannels(channels);
  refreshTable();
  closeAddChannelModal();
}

// Открытие модального окна удаления
function openDeleteModal(channelId) {
  const channels = getStoredChannels();
  const channel = channels.find((ch) => ch.id === channelId);
  if (!channel) {
    return;
  }
  selectedDeleteChannelId = channelId;
  $("#confirmDeleteChannelName").text(channel.name || "Без названия");
  const modal = new bootstrap.Modal(
    document.getElementById("confirmDeleteModal")
  );
  modal.show();
}

// Подтверждение удаления
function confirmDeleteChannel() {
  if (!selectedDeleteChannelId) {
    return;
  }
  deleteChannel(selectedDeleteChannelId);
  const modal = bootstrap.Modal.getInstance(
    document.getElementById("confirmDeleteModal")
  );
  if (modal) {
    modal.hide();
  }
}

// Открытие модального окна редактирования
function openEditChannelModal(channelId) {
  const channels = getStoredChannels();
  const channel = channels.find((ch) => ch.id === channelId);
  if (!channel) {
    return;
  }
  selectedEditChannelId = channelId;
  $("#editChannelName").val(channel.name || "");
  $("#editErrorMessage").hide().text("");
  const modal = new bootstrap.Modal(
    document.getElementById("editChannelModal")
  );
  modal.show();
}

// Сохранение нового имени канала
function saveEditedChannel() {
  const newName = $("#editChannelName").val().trim();

  if (!newName) {
    showEditError("Пожалуйста, введите название канала.");
    return;
  }

  const channels = getStoredChannels();
  const channelIndex = channels.findIndex(
    (ch) => ch.id === selectedEditChannelId
  );

  if (channelIndex === -1) {
    showEditError("Канал не найден.");
    return;
  }

  // Проверка на дубликаты по названию (кроме текущего канала)
  const hasDuplicate = channels.some(
    (ch) =>
      ch.id !== selectedEditChannelId &&
      ch.name &&
      ch.name.toLowerCase() === newName.toLowerCase()
  );

  if (hasDuplicate) {
    showEditError("Канал с таким названием уже существует.");
    return;
  }

  channels[channelIndex].name = newName;
  saveChannels(channels);
  refreshTable();

  const modal = bootstrap.Modal.getInstance(
    document.getElementById("editChannelModal")
  );
  if (modal) {
    modal.hide();
  }
}

// Удаление канала
function deleteChannel(channelId) {
  const channels = getStoredChannels();
  const filteredChannels = channels.filter((ch) => ch.id !== channelId);
  saveChannels(filteredChannels);
  refreshTable();
}

// Показ ошибки в модалке редактирования
function showEditError(message) {
  $("#editErrorMessage").text(message).show();
}

// Показ ошибки
function showError(message) {
  $("#errorMessage").text(message).show();
  // Прокрутка к ошибке
  $("html, body").animate(
    {
      scrollTop: $("#errorMessage").offset().top - 100,
    },
    300
  );
}

// Экспорт каналов в JSON файл
function exportChannels() {
  const channels = getStoredChannels();

  if (channels.length === 0) {
    alert("Нет каналов для экспорта.");
    return;
  }

  // Формируем структуру данных для экспорта
  const exportData = {
    version: "1.0",
    exportDate: new Date().toISOString(),
    channels: channels,
  };

  try {
    // Экспортируем только в JSON формате
    const dataStr = JSON.stringify(exportData, null, 2);

    // Проверяем, что JSON валидный
    JSON.parse(dataStr);

    const dataBlob = new Blob([dataStr], { type: "application/json" });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `telegram_channels_${
      new Date().toISOString().split("T")[0]
    }.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    // Показываем уведомление об успешном экспорте
    showSuccessMessage(`Экспортировано каналов: ${channels.length}`);
  } catch (error) {
    alert("Ошибка при экспорте данных: " + error.message);
    console.error("Ошибка экспорта:", error);
  }
}

// Импорт каналов из JSON файла
function importChannels(file) {
  // Проверка расширения файла
  const fileName = file.name.toLowerCase();
  if (!fileName.endsWith(".json")) {
    alert("Ошибка: Файл должен иметь расширение .json");
    return;
  }

  // Проверка MIME типа (если доступен)
  if (file.type && file.type !== "application/json" && file.type !== "") {
    alert("Ошибка: Файл должен быть в формате JSON (application/json)");
    return;
  }

  const reader = new FileReader();

  reader.onload = function (e) {
    try {
      // Парсим JSON
      let importedData;
      try {
        importedData = JSON.parse(e.target.result);
      } catch (parseError) {
        throw new Error(
          "Неверный формат JSON файла. Файл поврежден или не является валидным JSON."
        );
      }

      // Проверяем структуру данных
      let importedChannels;

      // Поддерживаем два формата:
      // 1. Новый формат с метаданными: { version, exportDate, channels: [...] }
      // 2. Старый формат: массив каналов напрямую
      if (importedData && Array.isArray(importedData)) {
        // Старый формат - массив напрямую
        importedChannels = importedData;
      } else if (
        importedData &&
        importedData.channels &&
        Array.isArray(importedData.channels)
      ) {
        // Новый формат - объект с полем channels
        importedChannels = importedData.channels;
      } else {
        throw new Error(
          'Неверный формат файла. Ожидается JSON файл с массивом каналов или объект с полем "channels".'
        );
      }

      if (!importedChannels || importedChannels.length === 0) {
        alert("Файл не содержит каналов.");
        return;
      }

      // Валидация структуры каналов
      const validChannels = importedChannels.filter((ch) => {
        if (!ch || typeof ch !== "object") {
          return false;
        }
        // Канал должен иметь хотя бы name или url
        return ch.name || ch.url;
      });

      if (validChannels.length === 0) {
        throw new Error(
          'Файл не содержит валидных каналов. Каждый канал должен иметь поле "name" или "url".'
        );
      }

      if (validChannels.length < importedChannels.length) {
        const skipped = importedChannels.length - validChannels.length;
        console.warn(`Пропущено невалидных каналов: ${skipped}`);
      }

      // Запрашиваем подтверждение
      const confirmMessage =
        `Найдено каналов: ${validChannels.length}\n` +
        `Валидных: ${validChannels.length}\n\n` +
        `Выберите действие:\n` +
        `OK - Добавить к существующим каналам\n` +
        `Отмена - Заменить все каналы`;

      const addToExisting = confirm(confirmMessage);

      const existingChannels = getStoredChannels();
      let finalChannels;

      if (addToExisting) {
        // Добавляем к существующим, избегая дубликатов
        const existingUrls = new Set(existingChannels.map((ch) => ch.url));
        const newChannels = validChannels.filter(
          (ch) => !existingUrls.has(ch.url)
        );

        // Добавляем ID к новым каналам, если их нет
        newChannels.forEach((channel, index) => {
          if (!channel.id) {
            channel.id = "channel_" + Date.now() + "_" + index;
          }
          if (!channel.addedAt) {
            channel.addedAt = new Date().toISOString();
          }
        });

        finalChannels = [...existingChannels, ...newChannels];

        showSuccessMessage(`Добавлено новых каналов: ${newChannels.length}`);
      } else {
        // Заменяем все каналы
        validChannels.forEach((channel, index) => {
          if (!channel.id) {
            channel.id = "channel_" + Date.now() + "_" + index;
          }
          if (!channel.addedAt) {
            channel.addedAt = new Date().toISOString();
          }
        });

        finalChannels = validChannels;
        showSuccessMessage(`Импортировано каналов: ${validChannels.length}`);
      }

      saveChannels(finalChannels);
      refreshTable();
    } catch (error) {
      alert("Ошибка при импорте файла: " + error.message);
      console.error("Ошибка импорта:", error);
    }
  };

  reader.onerror = function () {
    alert("Ошибка при чтении файла.");
  };

  reader.readAsText(file);
}

// Показ сообщения об успехе
function showSuccessMessage(message) {
  // Создаем временное уведомление
  const notification = $(
    '<div class="alert alert-success alert-dismissible fade show position-fixed" style="top: 20px; right: 20px; z-index: 9999; min-width: 300px;">' +
      "<strong>Успешно!</strong> " +
      message +
      '<button type="button" class="btn-close" data-bs-dismiss="alert"></button>' +
      "</div>"
  );

  $("body").append(notification);

  // Автоматически скрываем через 3 секунды
  setTimeout(function () {
    notification.fadeOut(300, function () {
      $(this).remove();
    });
  }, 3000);
}
